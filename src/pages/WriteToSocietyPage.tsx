import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, LogIn, Pencil, Shield, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/auth-context';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Button } from '../components/ui/Button';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import supabase from '../supabase/client';
import { track } from '../lib/analytics';
import { site } from '../site';

const SOCIETY_TOPICS = [
  'Mental Health',
  'Education System',
  'Changes I Want to See',
  'Lived Experience',
  'Other',
] as const;

const MAX_CHARS = 5000;
const DRAFT_KEY = 'dfm-society-draft';

type Step = 'intro' | 'write' | 'review' | 'done';
const STEPS: { id: Step; label: string }[] = [
  { id: 'intro', label: 'Topic' },
  { id: 'write', label: 'Write' },
  { id: 'review', label: 'Review' },
];

interface MyLetter {
  id: string;
  topic: string | null;
  content: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

const STATUS_LABEL: Record<MyLetter['status'], { text: string; cls: string }> = {
  pending: { text: 'In review', cls: 'bg-[#FEE188]/60 border-[#FEE188]' },
  approved: { text: 'Shared', cls: 'bg-[#9FD89C]/40 border-[#9FD89C]' },
  rejected: { text: 'Not shared', cls: 'bg-[#FFD1BD]/50 border-[#FFD1BD]' },
};

const iconBtn =
  'w-10 h-10 -m-1.5 inline-flex items-center justify-center rounded-xl text-ink-muted transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F]';

// Moves focus to a step's heading when it mounts so screen readers announce the new step.
const focusOnMount = (el: HTMLHeadingElement | null) => el?.focus({ preventScroll: true });

function loadDraft(): { topic: string | null; content: string } {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupt draft: start fresh */ }
  return { topic: null, content: '' };
}

function Progress({ step }: { step: Step }) {
  const current = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center justify-center gap-2 mb-10" aria-label="Progress">
      {STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.id} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-comfortaa text-xs font-bold ${
                active
                  ? 'bg-[#46744F] border-[#46744F] text-[#F9F5ED]'
                  : done
                    ? 'bg-[#9FD89C]/50 border-[#9FD89C] text-[#46744F]'
                    : 'border-[#9FD89C] text-ink-muted'
              }`}
            >
              {done ? <Check size={12} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`font-comfortaa text-xs font-semibold ${active ? 'text-[#46744F]' : 'text-ink-muted'}`}>
              {s.label}
            </span>
            {i < STEPS.length - 1 && <span className="w-6 sm:w-10 h-px bg-[#9FD89C] mx-1" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

export function WriteToSocietyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const draft = loadDraft();
  const [step, setStep] = useState<Step>('intro');
  const [topic, setTopic] = useState<string | null>(draft.topic);
  const [content, setContent] = useState(draft.content);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [mine, setMine] = useState<MyLetter[]>([]);
  const [mineLoaded, setMineLoaded] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Autosave the draft locally (never sent anywhere until submission).
  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ topic, content }));
  }, [topic, content]);

  // Each step starts at the top; on phones the button that got you here is far down the page.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (!user) return;
    loadMine();
  // Intentionally keyed on the user id: re-fetch when the signed-in account
  // changes, not when the loader function is recreated each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function loadMine() {
    // Only this edition's letters: an India letter is managed on the India site.
    const { data } = await supabase
      .from('society_letters')
      .select('id, topic, content, status, created_at')
      .eq('edition', site.id)
      .order('created_at', { ascending: false });
    if (data) setMine(data as MyLetter[]);
    setMineLoaded(true);
  }

  async function submit() {
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    const { error: err } = editingId
      ? await supabase
          .from('society_letters')
          .update({ topic, content: content.trim() })
          .eq('id', editingId)
      : await supabase
          .from('society_letters')
          .insert({ user_id: user!.id, topic, content: content.trim(), edition: site.id });
    setSubmitting(false);
    if (err) {
      console.error('Failed to submit society letter:', err);
      setError(
        err.message?.includes('rate_limit')
          ? "You've reached the limit of 5 letters per day. Please try again tomorrow."
          : "Your letter couldn't be sent. Please try again."
      );
      return;
    }
    track('society_letter_submitted', { topic: topic ?? 'none', edited: !!editingId });
    localStorage.removeItem(DRAFT_KEY);
    setContent('');
    setTopic(null);
    setEditingId(null);
    setStep('done');
    loadMine();
  }

  function startEdit(l: MyLetter) {
    setTopic(l.topic);
    setContent(l.content);
    setEditingId(l.id);
    setStep('write');
  }

  // Leaving an edit drops the loaded letter so it doesn't linger as a new draft.
  function cancelEdit() {
    setEditingId(null);
    setTopic(null);
    setContent('');
    setStep('intro');
  }

  async function deleteLetter(id: string) {
    const { error: err } = await supabase
      .from('society_letters')
      .delete()
      .eq('id', id);
    if (err) {
      console.error('Failed to delete society letter:', err);
      setError("Couldn't delete that letter. Please try again.");
      return;
    }
    setMine((prev) => prev.filter((l) => l.id !== id));
    setDeleteId(null);
  }

  if (!user) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto px-4 py-24 text-center">
          <DfmIconSlot variant="pencil" size="lg" className="mx-auto mb-6" />
          <h1 className="font-comfortaa font-bold text-[#46744F] text-2xl mb-3">Write to Society</h1>
          <p className="font-handwriting text-ink-muted text-xl mb-8 leading-relaxed">
            Sign in to share your letter anonymously. Your name is never shown with it.
          </p>
          <Button variant="primary" onClick={() => navigate('/sign-in', { state: { from: '/society/write' } })} className="inline-flex items-center gap-2">
            <LogIn size={18} aria-hidden /> Sign in to continue
          </Button>
          <p className="font-comfortaa text-sm text-ink-muted mt-6">
            New here?{' '}
            <Link to="/sign-up" state={{ from: '/society/write' }} className="text-[#46744F] font-semibold underline underline-offset-2">
              Create an account
            </Link>
          </p>
        </div>
      </PageWrapper>
    );
  }

  const nearLimit = content.length > MAX_CHARS * 0.9;
  const myLetters = (
    <MyLetters
      mine={mine}
      loaded={mineLoaded}
      deleteId={deleteId}
      setDeleteId={setDeleteId}
      onDelete={deleteLetter}
      onEdit={startEdit}
      error={error}
    />
  );

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {step !== 'done' && <Progress step={step} />}

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {step === 'intro' && (
            <>
              <div className="text-center mb-8">
                <DfmIconSlot variant="glue" size="lg" className="mx-auto mb-4" />
                <h1 className="font-comfortaa font-bold text-[#46744F] text-3xl sm:text-4xl mb-3 leading-tight">
                  Write to Society
                </h1>
                <p className="font-handwriting text-ink-muted text-xl max-w-xl mx-auto leading-relaxed">
                  What do you want people to hear?
                </p>
              </div>

              <div className="bg-[#B7E3FF]/30 border-2 border-[#B7E3FF] rounded-2xl p-5 sm:p-6 max-w-xl mx-auto mb-8">
                <h3 className="font-comfortaa font-bold text-[#46744F] text-base mb-2 flex items-center gap-2">
                  <Shield size={18} aria-hidden /> Your letter will be anonymous.
                </h3>
                <p className="font-comfortaa text-ink-muted text-sm leading-relaxed">
                  Your name and profile will not be displayed with your letter. Please avoid
                  including information such as your full name, phone number, address, school
                  name, or other details that could identify you.
                </p>
              </div>

              <fieldset className="max-w-xl mx-auto mb-8">
                <legend className="font-comfortaa font-semibold text-ink text-sm mb-3">
                  Pick a topic <span className="font-normal text-ink-muted">(optional)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {SOCIETY_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={topic === t}
                      onClick={() => setTopic(topic === t ? null : t)}
                      className={`font-comfortaa text-sm font-semibold px-4 py-2.5 rounded-full border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F] focus-visible:ring-offset-2 ${
                        topic === t
                          ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]'
                          : 'border-[#9FD89C] text-[#46744F] hover:border-[#46744F]/60 hover:bg-[#9FD89C]/15'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="max-w-xl mx-auto mb-14">
                <Button variant="primary" size="lg" fullWidth onClick={() => { track('society_letter_started'); setStep('write'); }}>
                  {content.trim() ? 'Continue your letter' : 'Start writing'}
                </Button>
              </div>

              {myLetters}
            </>
          )}

          {step === 'write' && (
            <>
              <div className="text-center mb-6">
                <h1 ref={focusOnMount} tabIndex={-1} className="font-comfortaa font-bold text-[#46744F] text-3xl mb-3 leading-tight focus:outline-none">
                  {editingId ? 'Editing your letter' : 'Your Letter'}
                </h1>
                {topic && (
                  <span className="inline-block font-comfortaa text-sm font-semibold text-[#46744F] bg-[#9FD89C]/25 border border-[#9FD89C] px-3 py-1 rounded-full">
                    {topic}
                  </span>
                )}
              </div>

              {/* Paper area — same visual language as the notebook editor. */}
              <div className="rounded-2xl border-2 border-[#9FD89C]/60 overflow-hidden relative bg-[#faf8f2] transition-colors focus-within:border-[#46744F]">
                <div className="absolute inset-0 pointer-events-none bg-grid" style={{ backgroundSize: '20px 20px' }} />
                <label htmlFor="society-letter" className="sr-only">Your letter</label>
                <textarea
                  id="society-letter"
                  value={content}
                  onChange={(e) => setContent(e.target.value.slice(0, MAX_CHARS))}
                  autoFocus
                  aria-describedby="society-count"
                  placeholder="If society could hear one thing from you, what would you say?"
                  className="relative z-10 block w-full min-h-[50vh] sm:min-h-[22rem] bg-transparent px-5 py-4 font-handwriting text-[#2d4a35] placeholder:text-[#46744F]/50 focus:outline-none resize-y"
                  style={{ fontSize: '1.25rem', lineHeight: '1.8' }}
                />
              </div>
              <div className="flex justify-between items-center mt-2 gap-4">
                <span className="font-comfortaa text-xs text-ink-muted">Draft saved on this device</span>
                <span id="society-count" className={`font-comfortaa text-xs tabular-nums ${nearLimit ? 'text-[#a45a3a] font-semibold' : 'text-ink-muted'}`}>
                  {content.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between mt-8">
                <Button variant="ghost" onClick={editingId ? cancelEdit : () => setStep('intro')}>
                  {editingId ? 'Cancel edit' : 'Back'}
                </Button>
                <Button variant="primary" onClick={() => setStep('review')} disabled={!content.trim()}>
                  Review letter
                </Button>
              </div>
            </>
          )}

          {step === 'review' && (
            <>
              <div className="text-center mb-8">
                <h1 ref={focusOnMount} tabIndex={-1} className="font-comfortaa font-bold text-[#46744F] text-3xl mb-4 leading-tight focus:outline-none">Before you send it</h1>
                <p className="font-comfortaa text-ink-muted text-sm max-w-xl mx-auto leading-relaxed">
                Your letter will be submitted anonymously. Make sure you haven't included your
                name, contact information, school, address, or other information that could
                identify you.
                </p>
              </div>

              <div className="bg-[#FEE188]/30 border-2 border-[#FEE188] rounded-2xl p-5 sm:p-6 mb-8">
                {topic && (
                  <p className="font-comfortaa text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">{topic}</p>
                )}
                <p className="font-handwriting text-[#2d4a35] text-xl leading-relaxed whitespace-pre-wrap break-words">{content}</p>
              </div>

              {error && (
                <p role="alert" className="font-comfortaa text-sm text-[#8a4a2e] bg-[#FFD1BD]/40 border border-[#FFD1BD] rounded-xl px-4 py-3 text-center mb-4">{error}</p>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between">
                <Button variant="ghost" onClick={() => setStep('write')}>Back to Edit</Button>
                <Button variant="primary" onClick={submit} disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send to Society'}
                </Button>
              </div>
            </>
          )}

          {step === 'done' && (
            <>
              <div className="text-center py-8">
                <div className="w-20 h-20 rounded-full bg-[#9FD89C]/40 border-2 border-[#9FD89C] flex items-center justify-center mx-auto mb-6">
                  <Check size={36} className="text-[#46744F]" aria-hidden />
                </div>
                <h1 ref={focusOnMount} tabIndex={-1} className="font-comfortaa font-bold text-[#46744F] text-3xl mb-3 leading-tight focus:outline-none">Your Voice Matters</h1>
                <p className="font-handwriting text-ink-muted text-xl mb-2 leading-relaxed">
                  Your letter has been submitted. Thank you for sharing your perspective.
                </p>
                <p className="font-comfortaa text-ink-muted text-sm mb-8 max-w-sm mx-auto leading-relaxed">
                  Your letter may be reviewed before it is shared with others.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center mb-14">
                  {site.features.societyPage ? (
                    <Button variant="primary" onClick={() => navigate('/society')}>Read letters to society</Button>
                  ) : (
                    <Button variant="primary" onClick={() => navigate('/stories')}>Read Community Stories</Button>
                  )}
                  <Button variant="ghost" onClick={() => setStep('intro')}>Write another</Button>
                </div>
              </div>

              {myLetters}
            </>
          )}
        </motion.div>
      </div>
    </PageWrapper>
  );
}

function MyLetters({
  mine,
  loaded,
  deleteId,
  setDeleteId,
  onDelete,
  onEdit,
  error,
}: {
  mine: MyLetter[];
  loaded: boolean;
  deleteId: string | null;
  setDeleteId: (id: string | null) => void;
  onDelete: (id: string) => void;
  onEdit: (l: MyLetter) => void;
  error: string;
}) {
  if (loaded && mine.length === 0) return null;
  return (
    <section className="max-w-xl mx-auto border-t border-[#9FD89C]/40 pt-8" aria-labelledby="my-society-letters">
      <h2 id="my-society-letters" className="font-comfortaa font-bold text-[#46744F] text-base mb-1">Your letters to society</h2>
      <p className="font-comfortaa text-xs text-ink-muted mb-4">Only you see this list. You can edit a letter while it's in review.</p>
      {error && <p role="alert" className="font-comfortaa text-sm text-[#8a4a2e] mb-3">{error}</p>}
      {!loaded ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading your letters">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 rounded-2xl border-2 border-[#9FD89C]/30 bg-[#9FD89C]/10 animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {mine.map((l) => (
            <li key={l.id} className="bg-[#F9F5ED] border-2 border-[#9FD89C]/40 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`flex-shrink-0 font-comfortaa text-xs font-semibold text-ink px-2.5 py-0.5 rounded-full border ${STATUS_LABEL[l.status].cls}`}>
                    {STATUS_LABEL[l.status].text}
                  </span>
                  {l.topic && <span className="font-comfortaa text-xs text-ink-muted truncate">{l.topic}</span>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {l.status === 'pending' && (
                    <button
                      onClick={() => onEdit(l)}
                      className={`${iconBtn} hover:text-[#46744F] hover:bg-[#9FD89C]/20`}
                      aria-label="Edit letter"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteId(l.id)}
                    className={`${iconBtn} hover:text-[#a45a3a] hover:bg-[#FFD1BD]/30`}
                    aria-label="Delete letter"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <p className="font-handwriting text-[#2d4a35] text-lg leading-relaxed line-clamp-3 break-words">{l.content}</p>
              {deleteId === l.id && (
                <div className="mt-3 pt-3 border-t border-[#FFD1BD] flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="font-comfortaa text-xs text-ink w-full sm:w-auto sm:flex-1">Delete this letter? This can't be undone.</span>
                  <button onClick={() => setDeleteId(null)} className="font-comfortaa text-xs font-semibold px-4 py-2 border-2 border-[#9FD89C] rounded-xl text-[#46744F] hover:bg-[#9FD89C]/15 transition-colors">Cancel</button>
                  <button onClick={() => onDelete(l.id)} className="font-comfortaa text-xs font-semibold px-4 py-2 bg-[#c0583a] border-2 border-[#c0583a] rounded-xl text-white hover:bg-[#a84a30] transition-colors">Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
