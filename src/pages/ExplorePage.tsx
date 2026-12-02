import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Award, ExternalLink, Mail, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/auth-context';
import supabase from '../supabase/client';
import { site } from '../site';
import { SocietyLettersSection } from '../components/explore/SocietyLettersSection';
import { track } from '../lib/analytics';
import { entries, newEntry } from '../lib/notebook';

// ── Shared notebook chrome (spiral rings + today's date) ─────────────────────
function NotebookHeader() {
  const today = new Date();
  const dateStr = today.toLocaleDateString(site.locale, { month: 'long', day: 'numeric', year: 'numeric' });
  const todayIdx = today.getDay();
  return (
    <>
      <div className="flex items-center justify-between px-5 pt-3 pb-2 border-b border-[#c8b89a]/30" aria-hidden>
        {Array.from({ length: 18 }).map((_, i) => (
          <div key={i} className="w-3 h-3 rounded-full border-[1.5px] border-[#9b8c72]/45 bg-[#e4ddd0]" />
        ))}
      </div>
      <div className="flex items-center justify-between px-5 pt-2 pb-1">
        <span className="font-mono text-ink-muted text-xs tracking-wider">{dateStr}</span>
        <div className="flex gap-2" aria-hidden>
          {['s', 'm', 't', 'w', 't', 'f', 's'].map((d, i) => (
            <span key={i} className={`font-mono text-xs ${i === todayIdx ? 'text-[#46744F] font-bold' : 'text-ink-muted'}`}>{d}</span>
          ))}
        </div>
      </div>
    </>
  );
}

// ── Non-Resume Accomplishments ────────────────────────────────────────────────
function NonResumeSection() {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <div className="space-y-3">
        <div className="bg-[#FFD1BD]/20 border-2 border-[#FFD1BD]/60 rounded-2xl p-5">
          <p className="font-comfortaa text-xs text-ink-muted uppercase tracking-widest mb-1">Saved</p>
          <p className="font-handwriting text-ink text-lg leading-relaxed whitespace-pre-wrap">{text}</p>
        </div>
        <button onClick={() => setSaved(false)} className="font-comfortaa text-xs text-ink-muted underline hover:text-[#46744F] transition-colors">Edit</button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="font-comfortaa text-ink-muted text-sm leading-relaxed">
        Share something you're proud of that would never go on your resume. It could be a small act of kindness, a personal growth moment, or anything meaningful to you that wouldn't impress a hiring manager.
      </p>
      <div className="relative rounded-2xl overflow-hidden border border-[#c8b89a]/60 shadow-sm" style={{ background: '#faf8f2' }}>
        <NotebookHeader />
        {/* Grid */}
        <div className="absolute inset-0 top-16 pointer-events-none" style={{
          backgroundImage: `linear-gradient(rgba(93,142,103,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(93,142,103,0.07) 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }} />
        {/* Body */}
        <div className="relative z-10 mx-4 mt-2 mb-4 border border-[#46744F]/25 rounded focus-within:border-[#46744F] transition-colors">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            aria-label="Something you are proud of"
            placeholder="Write about something you're proud of that you'd never put on an application..."
            className="w-full bg-transparent px-3 py-3 font-handwriting text-ink text-lg leading-relaxed placeholder:text-ink-muted/70 focus:outline-none resize-none"
            style={{ fontFamily: "'Caveat', cursive", fontSize: '1.1rem', lineHeight: '1.9' }}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => { if (text.trim()) setSaved(true); }} disabled={!text.trim()}>
          Save
        </Button>
      </div>
    </div>
  );
}

// ── Vision Board ─────────────────────────────────────────────────────────────
function VisionBoardSection() {
  const [option, setOption] = useState<'slides' | 'canva'>('slides');

  const slidesSteps: React.ReactNode[] = [
    <>Go to <a href="https://slides.new" target="_blank" rel="noreferrer" className="text-[#46744F] underline underline-offset-2">slides.new</a></>,
    'Click File → Page setup → Custom and choose 8.5 x 11 or 11 x 8.5 inches',
    'Add images (Insert → Image → Search the web)',
    'Add text boxes with quotes, goals, or words that matter to you',
    'Click File → Download → JPEG or PDF, and save your file',
  ];
  const canvaSteps: React.ReactNode[] = [
    <>Go to <a href="https://canva.com" target="_blank" rel="noreferrer" className="text-[#46744F] underline underline-offset-2">canva.com</a> and log in or create a free account</>,
    'Search for "vision board" or "poster" to start',
    'Add images, words, and designs that reflect your goals',
    'Click Share → Download, select PNG or PDF, and save your file',
  ];
  const steps = option === 'slides' ? slidesSteps : canvaSteps;
  const dotColor = option === 'slides' ? 'bg-[#FFD1BD]/60 border-[#FFD1BD]' : 'bg-[#B7E3FF]/60 border-[#B7E3FF]';

  return (
    <div className="space-y-4">
      <p className="font-comfortaa text-ink-muted text-sm leading-relaxed">
        A vision board is a visual representation of your goals, values, and the future you want to build. It's personal, creative, and doesn't have to be about academics or career.
      </p>

      {/* Notebook shell */}
      <div className="relative rounded-2xl overflow-hidden border border-[#c8b89a]/60 shadow-sm" style={{ background: '#faf8f2' }}>
        <NotebookHeader />
        {/* Grid */}
        <div className="absolute inset-0 top-16 pointer-events-none" style={{
          backgroundImage: `linear-gradient(rgba(93,142,103,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(93,142,103,0.07) 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }} />

        <div className="relative z-10 px-5 pt-3 pb-5 space-y-4">
          {/* Option tabs inside notebook */}
          <div className="flex gap-2">
            {(['slides', 'canva'] as const).map((o) => (
              <button
                key={o}
                onClick={() => setOption(o)}
                className={`font-comfortaa font-semibold text-xs px-3 py-1 rounded-full border-2 transition-all ${
                  option === o
                    ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]'
                    : 'border-[#9FD89C]/50 text-ink-muted hover:border-[#46744F]'
                }`}
              >
                {o === 'slides' ? 'Google Slides' : 'Canva'}
              </button>
            ))}
          </div>

          {/* Steps in handwriting style */}
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs font-mono font-bold text-[#46744F] flex-shrink-0 mt-0.5 ${dotColor}`}>{i + 1}</span>
                <span className="font-handwriting text-ink text-base leading-snug" style={{ fontFamily: "'Caveat', cursive" }}>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Padlet embed */}
      <div>
        <p className="font-handwriting text-ink-muted text-base mb-2" style={{ fontFamily: "'Caveat', cursive" }}>
          Ready to share? Upload it to our community wall. Posts are anonymous and reviewed first.
        </p>
        <div className="rounded-2xl overflow-hidden border border-[#c8b89a]/50 shadow-sm" style={{ height: 480 }}>
          <iframe
            src="https://padlet.com/embed/az8l0z5n3ovuib6a"
            allow="camera;microphone;geolocation"
            className="w-full h-full border-0"
            title="Dear Future Me Vision Board Community Padlet"
          />
        </div>
        <a
          href="https://padlet.com/suhani3/dear-future-me-az8l0z5n3ovuib6a"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 min-h-11 font-comfortaa text-sm text-ink-muted hover:text-[#46744F] transition-colors"
        >
          Open Padlet in new tab <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}

// ── Letter to Future Self ─────────────────────────────────────────────────────
function LetterSection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSave = async () => {
    if (!body.trim()) return;
    if (!user) {
      navigate('/sign-in');
      return;
    }
    setSaveError('');
    const { error } = await entries().insert(newEntry('letter', title.trim() || 'Untitled', body.trim()));
    if (error) {
      console.error('Failed to save letter:', error);
      setSaveError('Something went wrong. Please try again.');
    } else {
      track('future_letter_saved', { type: 'explore_letter' });
      setSaved(true);
    }
  };

  if (saved) {
    return (
      <div className="space-y-4">
        <div className="bg-[#FEE188]/20 border-2 border-[#FEE188]/60 rounded-2xl p-6">
          <p className="font-comfortaa text-xs text-ink-muted uppercase tracking-widest mb-1">Saved letter</p>
          {title && <h3 className="font-comfortaa font-bold text-[#46744F] text-base mb-3">{title}</h3>}
          <p className="font-handwriting text-ink text-lg leading-relaxed whitespace-pre-wrap">{body}</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => setSaved(false)}
            className="font-comfortaa text-sm text-ink-muted underline hover:text-[#46744F] transition-colors"
          >
            Edit letter
          </button>
          <Button size="sm" onClick={() => navigate('/notebook')}>
            View all my letters
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="font-comfortaa text-ink-muted text-sm leading-relaxed">
        Write a letter to your future self about what truly matters in your life. What would you want to remind yourself about when you're feeling overwhelmed?
      </p>


      {/* Notebook-style paper */}
      <div className="relative rounded-2xl overflow-hidden border border-[#c8b89a]/60 shadow-md"
        style={{ background: '#faf8f2' }}>

        <NotebookHeader />

        {/* Title row */}
        <div className="relative z-10 mx-4 mt-2 mb-1 border border-[#46744F]/25 rounded bg-[#FFFCF6] focus-within:border-[#46744F] transition-colors">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="title" aria-label="Letter title"
            className="w-full bg-transparent px-3 min-h-11 font-mono text-ink text-sm placeholder:text-ink-muted/70 focus:outline-none"
          />
        </div>

        {/* Body area */}
        <div className="relative z-10 mx-4 mb-4 border border-[#46744F]/25 rounded bg-[#FFFCF6] focus-within:border-[#46744F] transition-colors">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={14}
            aria-label="Letter" placeholder="Dear Future Me,&#10;&#10;I want you to know..."
            className="w-full bg-transparent px-3 py-3 font-handwriting text-ink text-lg leading-relaxed placeholder:text-ink-muted/70 focus:outline-none resize-none"
            style={{ fontFamily: "'Caveat', cursive", fontSize: '1.1rem', lineHeight: '1.9' }}
          />
        </div>

        {/* Footer row */}
        <div className="relative z-10 flex justify-end px-5 pb-3 gap-2">
          <span className="font-mono text-ink-muted text-xs self-end">{body.length} chars</span>
        </div>
      </div>

      {saveError && (
        <p className="font-comfortaa text-red-700 text-sm">{saveError}</p>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/notebook')}
          className="font-comfortaa text-sm text-ink-muted hover:text-[#46744F] transition-colors underline min-h-11"
        >
          View my saved letters
        </button>
        <Button size="sm" onClick={handleSave} disabled={!body.trim()}>
          {user ? 'Save letter' : 'Sign in to save'}
        </Button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function ExplorePage() {
  const { hash } = useLocation();
  // Arriving via /explore#society: keep the accordion closed so the letters sit near the top.
  const [open, setOpen] = useState<string | null>(() => (hash === '#society' ? null : 'letter'));
  const [communityCount, setCommunityCount] = useState(650);

  // React Router doesn't scroll to hash targets on its own.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
  }, [hash]);

  useEffect(() => {
    supabase.rpc('count_community_letters').then(({ data, error }) => {
      if (error) console.error('count_community_letters RPC error:', error);
      else if (typeof data === 'number') setCommunityCount(data);
    });
  }, []);

  const activities = [
    {
      id: 'non-resume',
      icon: <Award size={20} />,
      color: 'bg-[#FFD1BD]/30 border-[#FFD1BD]',
      iconBg: 'bg-[#FFD1BD]/50',
      tag: 'Personal Growth',
      title: 'Non-Resume Accomplishments',
      subtitle: 'Celebrate what matters beyond the application.',
      body: <NonResumeSection />,
    },
    {
      id: 'vision-board',
      icon: <DfmIconSlot variant="scissors" size="xs" />,
      color: 'bg-[#B7E3FF]/20 border-[#B7E3FF]',
      iconBg: 'bg-[#B7E3FF]/50',
      tag: 'Creative',
      title: 'Create Your Vision Board',
      subtitle: 'A visual map of the future you want to grow toward.',
      body: <VisionBoardSection />,
    },
    {
      id: 'letter',
      icon: <Mail size={20} />,
      color: 'bg-[#FEE188]/20 border-[#FEE188]',
      iconBg: 'bg-[#FEE188]/50',
      tag: 'Reflection',
      title: 'Letter to Your Future Self',
      subtitle: `${communityCount.toLocaleString()} letters saved by our community.`,
      body: <LetterSection />,
    },
  ];

  return (
    <PageWrapper>
      <div className="dfm-container dfm-section">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center gap-3 mb-4">
            <DfmIconSlot variant="pencil" size="md" />
            <DfmIconSlot variant="scissors" size="md" />
          </div>
          <p className="dfm-eyebrow mb-3">step 2: choose what you need</p>
          <h1 className="dfm-h1 mb-4">
            Choose what you need today.
          </h1>
          <p className="dfm-lead max-w-xl mx-auto">
            Some days you need to write. Some days you need to breathe. Some days you need to remember you are still becoming.
          </p>
        </div>

        {/* Activity accordion cards */}
        <motion.div
          className="flex flex-col gap-4"
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {activities.map((act) => {
            const isOpen = open === act.id;
            return (
              <motion.div
                key={act.id}
                className={`border-2 rounded-2xl overflow-hidden transition-colors duration-300 ${act.color}`}
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.4 }}
              >
                {/* Card header — always visible */}
                <button
                  onClick={() => {
                    if (!isOpen) track('explore_item_clicked', { item: act.id });
                    setOpen(isOpen ? null : act.id);
                  }}
                  aria-expanded={isOpen}
                  className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-white/20 transition-colors"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#46744F] ${act.iconBg}`}>
                    {act.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-comfortaa text-xs font-bold text-ink-muted uppercase tracking-widest">{act.tag}</span>
                    </div>
                    <h3 className="font-comfortaa font-bold text-[#46744F] text-base leading-snug">{act.title}</h3>
                    <p className="font-handwriting text-ink-muted text-sm leading-snug">{act.subtitle}</p>
                  </div>
                  <div className="text-ink-muted flex-shrink-0">
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </button>

                {/* Expanded body — animated */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      key="body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-6 pt-1 border-t border-[#46744F]/10">
                        {act.body}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </motion.div>

        <p className="text-center mt-10 font-handwriting text-ink-muted text-lg">
          There's no wrong choice here. Whatever you pick is the right one.
        </p>

        <SocietyLettersSection />

      </div>
      </div>
    </PageWrapper>
  );
}
