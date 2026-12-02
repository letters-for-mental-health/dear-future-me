import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Shield, X } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { PageWrapper } from '../components/layout/PageWrapper';
import supabase from '../supabase/client';
import { site, type SiteId } from '../site';

interface Letter {
  id: string;
  user_id: string;
  topic: string | null;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  moderation_reason: string | null;
  created_at: string;
  edition: SiteId;
}

const TABS = ['pending', 'approved', 'rejected'] as const;
const EDITION_LABEL: Record<SiteId, string> = { us: 'US', india: 'India' };
const TAB_LABEL: Record<(typeof TABS)[number], string> = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };

export function SocietyModerationPage() {
  const { user, loading } = useAuth();
  const [isModerator, setIsModerator] = useState<boolean | null>(null);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [lettersLoaded, setLettersLoaded] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>('pending');
  const [edition, setEdition] = useState<SiteId>(site.id);
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [showAuthor, setShowAuthor] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setIsModerator(null); return; }
    supabase
      .from('society_moderators')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => setIsModerator(!!data));
  // Intentionally keyed on the user id: re-check moderator status when the
  // signed-in account changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!isModerator) return;
    let stale = false;
    load(edition, () => stale);
    return () => { stale = true; };
  }, [isModerator, edition]);

  // One edition at a time, so a US letter is never approved into the India feed by mistake.
  async function load(ed: SiteId, isStale: () => boolean) {
    setLetters([]);
    setLettersLoaded(false);
    setError('');
    const { data, error: err } = await supabase
      .from('society_letters')
      .select('id, user_id, topic, content, status, moderation_reason, created_at, edition')
      .eq('edition', ed)
      .order('created_at', { ascending: false });
    if (isStale()) return;
    setLettersLoaded(true);
    if (err) {
      console.error('Failed to load letters:', err);
      setError("Couldn't load letters. Refresh to retry.");
      return;
    }
    setLetters((data as Letter[]) ?? []);
  }

  async function setStatus(id: string, status: Letter['status'], modReason: string | null) {
    setError('');
    const { error: err } = await supabase
      .from('society_letters')
      .update({ status, moderation_reason: modReason })
      .eq('id', id);
    if (err) {
      console.error('Failed to update letter:', err);
      setError("Couldn't update that letter. Try again.");
      return;
    }
    setLetters((prev) => prev.map((l) => (l.id === id ? { ...l, status, moderation_reason: modReason } : l)));
    setReasonFor(null);
    setReason('');
  }

  const checking = loading || (!!user && isModerator === null);

  if (checking || !user || isModerator === false) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto px-4 py-24 text-center" aria-busy={checking}>
          <Shield size={32} className="mx-auto text-green-deep mb-4" aria-hidden />
          <h1 className="font-comfortaa font-bold text-green-deep text-2xl mb-3">Moderation</h1>
          <p className="font-comfortaa text-ink-muted text-sm">
            {checking ? 'Checking access…' : 'This area is for Dear Future Me moderators only.'}
          </p>
        </div>
      </PageWrapper>
    );
  }

  const visible = letters.filter((l) => l.status === tab);

  return (
    <PageWrapper>
      <div className="dfm-container max-w-3xl py-10 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 mb-6">
          <div>
            <h1 className="font-comfortaa font-bold text-green-deep text-2xl mb-1">Society letter moderation</h1>
            <p className="font-comfortaa text-ink-muted text-xs">
              Author identity is internal. Never share it outside moderation.
            </p>
          </div>
          {/* US and India feeds are separate. Moderate one at a time. */}
          <div className="inline-flex p-1 rounded-full bg-[#9FD89C]/20 border border-[#9FD89C]/60" role="group" aria-label="Edition">
            {(['us', 'india'] as const).map((ed) => (
              <button
                key={ed}
                onClick={() => setEdition(ed)}
                aria-pressed={edition === ed}
                className={`font-comfortaa text-sm font-semibold px-4 min-h-9 rounded-full transition-colors ${
                  edition === ed ? 'bg-[#46744F] text-[#F9F5ED]' : 'text-ink hover:bg-[#9FD89C]/30'
                }`}
              >
                {EDITION_LABEL[ed]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter by status">
          {TABS.map((t) => {
            const count = letters.filter((l) => l.status === t).length;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={`inline-flex items-center gap-2 font-comfortaa text-sm font-semibold px-4 min-h-10 rounded-full border-2 transition-colors whitespace-nowrap ${
                  tab === t
                    ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]'
                    : 'border-[#9FD89C] text-ink hover:border-[#46744F]/60'
                }`}
              >
                {TAB_LABEL[t]}
                <span className={`text-xs tabular-nums px-1.5 rounded-full ${tab === t ? 'bg-[#F9F5ED]/20' : 'bg-[#9FD89C]/30'}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="font-comfortaa text-sm text-[#8a4a2e] bg-[#FFD1BD]/40 border border-[#FFD1BD] rounded-xl px-4 py-3 mb-4">{error}</p>}

        {!lettersLoaded ? (
          <p className="font-comfortaa text-ink-muted text-sm" aria-busy="true">Loading letters…</p>
        ) : visible.length === 0 && (
          <p className="font-comfortaa text-ink-muted text-sm py-8 text-center border-2 border-dashed border-[#9FD89C]/50 rounded-2xl">
            No {TAB_LABEL[tab].toLowerCase()} letters.
          </p>
        )}

        <ul className="flex flex-col gap-4">
          {visible.map((l) => (
            <li key={l.id} className="bg-[#F9F5ED] border-2 border-[#9FD89C]/40 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span className="font-comfortaa text-xs font-bold uppercase tracking-wider text-ink bg-[#B7E3FF]/50 border border-[#B7E3FF] px-2.5 py-0.5 rounded-full">
                    {EDITION_LABEL[l.edition]}
                  </span>
                  {l.topic && (
                    <span className="font-comfortaa text-xs font-semibold text-ink bg-[#9FD89C]/25 border border-[#9FD89C] px-2.5 py-0.5 rounded-full">
                      {l.topic}
                    </span>
                  )}
                  <span className="font-comfortaa text-xs text-ink-muted">
                    {new Date(l.created_at).toLocaleDateString(site.locale, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                <button
                  onClick={() => setShowAuthor(showAuthor === l.id ? null : l.id)}
                  aria-expanded={showAuthor === l.id}
                  className="flex-shrink-0 flex items-center gap-1 font-comfortaa text-xs text-ink-muted hover:text-ink px-2 min-h-9 rounded-lg transition-colors"
                >
                  {showAuthor === l.id ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />} Author
                </button>
              </div>

              {showAuthor === l.id && (
                <p className="font-mono text-xs text-ink bg-[#FFD1BD]/30 border border-[#FFD1BD] rounded-lg px-2 py-1 mb-3 break-all">
                  user_id: {l.user_id}
                </p>
              )}

              <p className="font-handwriting text-[#2d4a35] text-xl leading-relaxed whitespace-pre-wrap break-words mb-4">{l.content}</p>

              {l.moderation_reason && (
                <p className="font-comfortaa text-xs text-ink-muted mb-3">Reason: {l.moderation_reason}</p>
              )}

              {reasonFor === l.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={`reason-${l.id}`} className="sr-only">Moderation reason (internal)</label>
                  <input
                    id={`reason-${l.id}`}
                    autoFocus
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason, internal only (optional)"
                    className="flex-1 min-w-[12rem] font-comfortaa text-base sm:text-sm text-ink bg-[#FFFDF8] border-2 border-[#9FD89C] rounded-xl px-3 min-h-10 focus:border-[#46744F]"
                  />
                  <button
                    onClick={() => setStatus(l.id, 'rejected', reason.trim() || null)}
                    className="font-comfortaa text-sm font-semibold px-4 min-h-10 bg-[#c0583a] rounded-xl text-white hover:bg-[#a84a30] transition-colors"
                  >
                    {l.status === 'approved' ? 'Remove letter' : 'Reject letter'}
                  </button>
                  <button
                    onClick={() => { setReasonFor(null); setReason(''); }}
                    aria-label="Cancel"
                    className="w-10 h-10 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-[#9FD89C]/20"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {l.status !== 'approved' && (
                    <button
                      onClick={() => setStatus(l.id, 'approved', null)}
                      className="flex items-center gap-1.5 font-comfortaa text-sm font-semibold px-4 min-h-10 bg-[#46744F] rounded-xl text-[#F9F5ED] hover:bg-[#3F6B49] transition-colors"
                    >
                      <Check size={14} aria-hidden /> Approve
                    </button>
                  )}
                  <button
                    onClick={() => setReasonFor(l.id)}
                    className="flex items-center gap-1.5 font-comfortaa text-sm font-semibold px-4 min-h-10 border-2 border-[#FFD1BD] rounded-xl text-[#8a4a2e] hover:bg-[#FFD1BD]/20 transition-colors"
                  >
                    <X size={14} aria-hidden /> {l.status === 'approved' ? 'Remove' : 'Reject'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </PageWrapper>
  );
}
