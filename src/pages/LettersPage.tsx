import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, LogIn, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/auth-context';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Button } from '../components/ui/Button';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { ENTRY_COLUMNS, type EntryRow, entries, importJournalsOnce, isSealed, newEntry, softDelete } from '../lib/notebook';
import { track } from '../lib/analytics';
import { site } from '../site';

// Letters to your future self. Same voice_entries rows as the notebook and the app
// (kind 'letter'), private to the author by RLS.

interface Letter {
  id: string;
  title: string;
  content: string;
  created_at: string;
  // Sealed by the app until this date: content not shown.
  opens?: string;
}

const DRAFT_KEY = 'dfm-self-letter-draft';
const toLetter = (r: EntryRow): Letter => {
  const sealed = isSealed(r);
  return { id: r.id, title: r.title ?? '', content: sealed ? '' : r.transcript, created_at: r.created_at, opens: sealed ? r.revisit_at! : undefined };
};

const longDate = (d: string) => new Date(d).toLocaleDateString(site.locale, { day: 'numeric', month: 'long', year: 'numeric' });
const hasTitle = (t: string) => !!t.trim() && t !== 'Untitled';

function loadDraft(): { title: string; content: string } {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* no storage or a corrupt draft: start fresh */ }
  return { title: '', content: '' };
}

export function LettersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draft] = useState(loadDraft);
  const [title, setTitle] = useState(draft.title);
  const [content, setContent] = useState(draft.content);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState('');
  const [letters, setLetters] = useState<Letter[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // The draft lives on this device until it is saved.
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, content })); } catch { /* storage off */ }
  }, [title, content]);

  useEffect(() => {
    if (!user) return;
    loadLetters();
  // Re-fetch when the signed-in account changes, not on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function loadLetters() {
    setStatus('loading');
    await importJournalsOnce(user!.id);
    const { data, error: err } = await entries()
      .select(ENTRY_COLUMNS)
      .eq('kind', 'letter')
      .is('deleted_at', null)
      .order('updated_at', { ascending: false });
    if (err) {
      console.error('Failed to load letters:', err);
      setStatus('error');
      return;
    }
    setLetters((data as EntryRow[]).map(toLetter));
    setStatus('ready');
  }

  async function save() {
    if (!content.trim() || saving) return;
    setSaving(true);
    setError('');
    const { data, error: err } = await entries()
      .insert(newEntry('letter', title.trim() || 'Untitled', content.trim()))
      .select(ENTRY_COLUMNS)
      .single();
    setSaving(false);
    if (err) {
      console.error('Failed to save letter:', err);
      setError("Your letter didn't save. Check your connection and try again. It's still here.");
      return;
    }
    track('future_letter_saved', { type: 'letters_page' });
    setLetters((prev) => [toLetter(data as EntryRow), ...prev]);
    setTitle('');
    setContent('');
    setJustSaved(true);
  }

  async function remove(id: string) {
    const { error: err } = await softDelete(id);
    if (err) {
      console.error('Failed to delete letter:', err);
      setError("Couldn't delete that letter. Please try again.");
      return;
    }
    setLetters((prev) => prev.filter((l) => l.id !== id));
    setDeleteId(null);
  }

  if (!user) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto px-4 py-24 text-center">
          <DfmIconSlot variant="notebook" size="lg" className="mx-auto mb-6" />
          <h1 className="dfm-h2 mb-3">Letters to Self</h1>
          <p className="font-handwriting text-ink-muted text-xl mb-8 leading-relaxed">
            Write to the person you will be after the exams. Sign in so your letters are kept for you, and only you.
          </p>
          <Button variant="primary" onClick={() => navigate('/sign-in', { state: { from: '/letters' } })} className="inline-flex items-center gap-2">
            <LogIn size={18} aria-hidden /> Sign in to write
          </Button>
          <p className="font-comfortaa text-sm text-ink-muted mt-6">
            New here?{' '}
            <Link to="/sign-up" state={{ from: '/letters' }} className="text-green-deep font-semibold underline underline-offset-2">
              Create an account
            </Link>
          </p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="dfm-container max-w-2xl py-12 sm:py-16">
        <header className="mb-8 sm:mb-10">
          <h1 className="dfm-h1 mb-4">Letters to Self</h1>
          <p className="dfm-lead text-pretty">
            Write to the person you will be after the exams. Tell them what today feels like and what you hope they remember. Only you can read these letters.
          </p>
        </header>

        {/* Composer: the same lined paper as the home page letter. */}
        <section aria-label="New letter">
          <div className="relative bg-[#FDFAF3] border border-line/60 rounded-2xl shadow-card overflow-hidden transition-[border-color,box-shadow] duration-200 focus-within:border-green-deep/60 focus-within:shadow-card-hover">
            <div className="absolute left-8 sm:left-12 top-0 bottom-0 w-px bg-[#FFD1BD]/80 pointer-events-none" aria-hidden />
            <div className="bg-lined pl-12 sm:pl-16 pr-5 sm:pr-8 pt-5 pb-4">
              <label htmlFor="letter-title" className="sr-only">Title (optional)</label>
              <input
                id="letter-title"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setJustSaved(false); }}
                maxLength={120}
                placeholder="Title (optional)"
                className="w-full bg-transparent font-comfortaa font-bold text-ink text-base placeholder:text-ink-muted/60 placeholder:font-semibold focus:outline-none focus-visible:outline-none mb-2"
              />
              <label htmlFor="letter-body" className="sr-only">Your letter</label>
              <textarea
                id="letter-body"
                value={content}
                onChange={(e) => { setContent(e.target.value); setJustSaved(false); }}
                placeholder={'Dear Future Me,\n\nRight now I am…'}
                className="block w-full min-h-[18rem] sm:min-h-[22rem] bg-transparent font-handwriting text-[#2d4a35] placeholder:text-ink-muted/60 focus:outline-none focus-visible:outline-none resize-y"
                style={{ fontSize: '1.3rem', lineHeight: '28px' }}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 mt-4">
            <p aria-live="polite" className="font-comfortaa text-xs text-ink-muted min-h-5 flex items-center gap-1.5">
              {justSaved ? (
                <><Check size={14} className="text-green-deep" aria-hidden /> Saved. It's in your letters below.</>
              ) : content.trim() ? (
                'Draft kept on this device until you save.'
              ) : null}
            </p>
            <Button variant="primary" onClick={save} disabled={!content.trim() || saving}>
              {saving ? 'Saving…' : 'Save letter'}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-4 font-comfortaa text-sm text-[#8a4a2e] bg-[#FFD1BD]/40 border border-[#FFD1BD] rounded-xl px-4 py-3">{error}</p>
          )}
        </section>

        <section aria-labelledby="your-letters" className="mt-16 sm:mt-20">
          <div className="flex items-baseline justify-between gap-4 mb-5 pb-3 border-b border-line/60">
            <h2 id="your-letters" className="dfm-h3 text-xl">Your letters</h2>
            {status === 'ready' && letters.length > 0 && (
              <span className="font-comfortaa text-xs text-ink-muted tabular-nums">{letters.length} saved</span>
            )}
          </div>

          {status === 'loading' && (
            <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading your letters">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-[#9FD89C]/10 border border-line/40 animate-pulse motion-reduce:animate-none" />
              ))}
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-8">
              <p className="dfm-body mb-3">Your letters didn't load.</p>
              <button onClick={loadLetters} className="dfm-link underline">Try again</button>
            </div>
          )}

          {status === 'ready' && letters.length === 0 && (
            <p className="font-handwriting text-ink-muted text-xl py-6">
              Nothing here yet. Your first letter will wait for you here.
            </p>
          )}

          {status === 'ready' && letters.length > 0 && (
            <ul className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {letters.map((l) => {
                  const open = openId === l.id;
                  return (
                    <motion.li
                      key={l.id}
                      layout="position"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                      className="bg-paper border border-line/60 rounded-2xl"
                    >
                      <button
                        onClick={() => setOpenId(open ? null : l.id)}
                        aria-expanded={open}
                        className="w-full text-left px-5 pt-4 pb-3 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-green-deep"
                      >
                        <span className="flex items-baseline justify-between gap-3 mb-1.5">
                          <span className={`font-comfortaa font-bold text-[15px] truncate ${hasTitle(l.title) ? 'text-ink' : 'text-ink-muted'}`}>
                            {hasTitle(l.title) ? l.title : 'Untitled letter'}
                          </span>
                          <span className="font-comfortaa text-xs text-ink-muted whitespace-nowrap">{longDate(l.created_at)}</span>
                        </span>
                        <span className={`block font-handwriting text-[#2d4a35] text-lg leading-relaxed break-words ${open ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}>
                          {l.opens ? `Sealed until ${longDate(l.opens)}.` : open ? l.content : l.content.replace(/\s+/g, ' ')}
                        </span>
                        <span className="block mt-2 font-comfortaa text-xs font-semibold text-ink underline underline-offset-4 decoration-[#9FD89C]">{open ? 'Show less' : 'Read letter'}</span>
                      </button>

                      {open && (
                        <div className="px-5 pb-4 flex justify-end">
                          {deleteId === l.id ? (
                            <div className="w-full pt-3 border-t border-[#FFD1BD] flex flex-wrap items-center gap-x-3 gap-y-2">
                              <span className="font-comfortaa text-xs text-ink w-full sm:w-auto sm:flex-1">Delete this letter? You can't get it back.</span>
                              <button onClick={() => setDeleteId(null)} className="font-comfortaa text-xs font-semibold px-4 min-h-10 border-2 border-[#9FD89C] rounded-xl text-ink hover:bg-[#9FD89C]/15 transition-colors">Keep it</button>
                              <button onClick={() => remove(l.id)} className="font-comfortaa text-xs font-semibold px-4 min-h-10 bg-[#c0583a] border-2 border-[#c0583a] rounded-xl text-white hover:bg-[#a84a30] transition-colors">Delete</button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteId(l.id)}
                              className="inline-flex items-center gap-1.5 font-comfortaa text-xs text-ink-muted hover:text-[#a45a3a] px-2 min-h-10 rounded-lg transition-colors"
                            >
                              <Trash2 size={14} aria-hidden /> Delete
                            </button>
                          )}
                        </div>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </PageWrapper>
  );
}
