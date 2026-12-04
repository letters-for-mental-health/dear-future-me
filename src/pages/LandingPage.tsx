import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, ArrowRight, ArrowUpRight, Pencil, Heart, BookOpen, Gamepad2, Users, Leaf } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SiteBanners } from '../components/banners/SiteBanners';
import { BEFORE_IT_BREAKS_URL, stories, gameChoices } from '../data';
import { site } from '../site';
import { track } from '../lib/analytics';
import supabase from '../supabase/client';

// ─── Mini components used only on the landing page ───────────────────────────

// Renders the final number first, so screenshots, crawlers and reduced-motion users
// never see a partial count. Counts up from 0 only when motion is allowed and the
// browser is not automated (navigator.webdriver is set by headless screenshot tools).
function CountUp({ target }: { target: number }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(target);
  const spring = useSpring(count, { stiffness: 40, damping: 15 });
  const display = useTransform(spring, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    if (reduceMotion || navigator.webdriver) return;
    spring.jump(0);
    count.jump(0);
    count.set(target);
  }, [target, count, spring, reduceMotion]);
  return <motion.span aria-label={target.toLocaleString()}>{display}</motion.span>;
}

function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`dfm-eyebrow mb-3 flex items-center gap-1.5 ${className}`}>{children}</p>;
}

function StickyNote({ text, rotate = '0deg', color = 'bg-[#FEE188]/70', className = '' }: {
  text: string;
  rotate?: string;
  color?: string;
  className?: string;
}) {
  return (
    <figure
      className={`${color} rounded-lg px-4 py-3 shadow-sm border border-white/50 ${className}`}
      style={{ transform: `rotate(${rotate})` }}
    >
      <span className="block w-2.5 h-2.5 rounded-full bg-[#46744F]/30" aria-hidden="true" />
      <blockquote className="font-handwriting text-ink text-lg leading-snug mt-1.5">{text}</blockquote>
    </figure>
  );
}

// Animates scaleX, not width, so the bar never triggers layout.
function MiniMeter({ label, value, barColor }: { label: string; value: number; barColor: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs font-comfortaa">
        <span className="font-semibold text-ink">{label}</span>
        <span className="text-ink-muted tabular-nums">{value}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-[#9FD89C]/20 overflow-hidden" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`h-full w-full rounded-full origin-left ${barColor} transition-transform duration-500 ease-out motion-reduce:transition-none`}
          style={{ transform: `scaleX(${value / 100})` }}
        />
      </div>
    </div>
  );
}

const steps = [
  { icon: Heart, dot: 'bg-[#FFD1BD]', title: 'Check in with yourself', body: 'A short, honest moment before anything else. No right answers.', cta: 'Begin', to: '/check-in' },
  { icon: BookOpen, dot: 'bg-[#FEE188]', title: 'Choose what you need', body: 'Write, reflect, build a vision board, or play Before It Breaks. Your call.', cta: 'Explore', to: '/explore' },
  { icon: Gamepad2, dot: 'bg-[#9FD89C]', title: 'Reflect, write, or play', body: 'Explore your inner world through guided prompts or the semester simulator.', cta: 'Try Before It Breaks', to: '#before-it-breaks-section' },
  { icon: Users, dot: 'bg-[#B7E3FF]', title: "See you're not alone", body: "Read anonymous stories from students who felt exactly what you're feeling now.", cta: 'Read stories', to: '/stories' },
  { icon: Leaf, dot: 'bg-[#46744F]', title: 'Leave with perspective', body: 'One small insight to carry with you. The kind that actually sticks.', cta: 'Check out', to: '/check-out' },
];

// Each stat carries its source. Survey figures match public/factsheet.html.
const fieldStats = [
  { stat: '1,000+ monthly users, 500 outside California', source: 'site analytics' },
  { stat: '89% of surveyed students could identify 3+ coping strategies', source: 'post-workshop survey' },
  { stat: '33% increase in comfort seeking help (2.11 to 2.80, +32.7%)', source: 'matched before and after surveys' },
];

const noteColors = ['bg-[#FEE188]/70', 'bg-[#B7E3FF]/45', 'bg-[#FFD1BD]/65', 'bg-[#9FD89C]/40'];
const noteTilts = ['-1deg', '0.8deg', '-0.5deg', '1.2deg', '-1.4deg', '0.5deg'];

const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.4, ease: [0.23, 1, 0.32, 1] },
} as const;

// ─── Main component ────────────────────────────────────────────────────────────

export function LandingPage() {
  const navigate = useNavigate();
  const [gameChoice, setGameChoice] = useState<number | null>(null);
  const [communityNotes, setCommunityNotes] = useState<string[]>([]);

  useEffect(() => {
    supabase
      .from('testimonials')
      .select('testimonial_content')
      .eq('is_approved', true)
      .order('created_at', { ascending: false })
      .limit(6)
      .then(({ data, error }) => {
        if (!error && data) {
          setCommunityNotes(data.map((r) => (r.testimonial_content as string) ?? '').filter(Boolean));
        }
      });
  }, []);

  const meters = gameChoice !== null
    ? { social: gameChoices[gameChoice].social, mental: 100 - gameChoices[gameChoice].stress, physical: gameChoices[gameChoice].energy }
    : { social: 70, mental: 65, physical: 75 };

  const go = (id: string, to: string) => {
    track('cta_clicked', { id, location: 'landing' });
    if (to.startsWith('#')) {
      document.getElementById(to.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate(to);
    }
  };

  const openBeforeItBreaks = () => {
    track('cta_clicked', { id: 'bib_enter', location: 'landing' });
    window.open(BEFORE_IT_BREAKS_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <PageWrapper>

      {/* ── HERO: the open letter + two doors ── */}
      <section className="relative overflow-hidden pt-12 pb-10 sm:pt-16">
        <Star className="absolute top-8 right-[8%] text-[#FEE188] animate-float opacity-50 pointer-events-none" size={26} fill="#FEE188" aria-hidden="true" />
        <Star className="absolute bottom-10 left-[4%] text-[#FEE188] animate-float-slow opacity-35 pointer-events-none" size={18} fill="#FEE188" aria-hidden="true" />

        <div className="dfm-container relative">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 lg:gap-8 items-stretch max-w-5xl mx-auto">

            {/* Open letter */}
            <div className="relative bg-[#FDFAF3] border border-line/60 rounded-2xl shadow-[0_8px_40px_rgba(93,142,103,0.13)] overflow-hidden">
              <div className="absolute left-10 sm:left-14 top-0 bottom-0 w-px bg-[#FFD1BD]/70 pointer-events-none" aria-hidden="true" />
              <div className="absolute left-3.5 sm:left-5 top-8 flex flex-col gap-12 pointer-events-none" aria-hidden="true">
                {[0, 1, 2].map((i) => <span key={i} className="w-3 h-3 rounded-full border-2 border-line/50 bg-[#F9F5ED]" />)}
              </div>
              <div className="bg-lined pl-14 sm:pl-20 pr-6 sm:pr-10 pt-8 pb-10">
                <p className="font-handwriting text-green-deep text-3xl sm:text-4xl mb-4">Dear Future Me,</p>

                <h1 className="font-comfortaa font-bold text-green-deep text-[2rem] sm:text-5xl leading-[1.12] tracking-tight text-balance mb-5">
                  You are <span className="relative inline-block">
                    more than
                    <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M2 4 Q80 3 118 8" stroke="#FEE188" strokeWidth="3" fill="none" strokeLinecap="round" />
                    </svg>
                  </span>{' '}
                  what you're trying to prove.
                </h1>

                <p className="dfm-lead mb-3 max-w-md">{site.copy.landingBeyond}</p>
                <p className="font-handwriting text-ink-muted text-2xl leading-snug mb-8 max-w-md">
                  Built for the student who looks fine on paper but feels overwhelmed inside.
                </p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Button variant="primary" size="lg" onClick={() => go('hero_check_in', '/check-in')}>
                    Start Reflection <ArrowRight size={18} aria-hidden="true" />
                  </Button>
                  <span className="font-comfortaa text-sm text-ink-muted">Takes about 2 minutes</span>
                </div>
              </div>
            </div>

            {/* Two doors */}
            <div className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => go('hero_explore', '/explore')}
                className="group text-left bg-[#FEE188]/30 border-2 border-[#FEE188] rounded-2xl p-5 card-hover"
              >
                <span className="flex items-start justify-between mb-2">
                  <span className="dfm-h3">Explore activities</span>
                  <ArrowUpRight size={18} className="text-green-deep shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
                <span className="block dfm-body">Write a letter, build a vision board, or play Before It Breaks.</span>
              </button>

              <button
                type="button"
                onClick={() => go('hero_stories', '/stories')}
                className="group flex-1 text-left bg-[#B7E3FF]/30 border-2 border-[#B7E3FF] rounded-2xl p-5 card-hover flex flex-col"
              >
                <span className="flex items-start justify-between mb-3 w-full">
                  <span className="dfm-h3">Student stories</span>
                  <ArrowUpRight size={18} className="text-green-deep shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-2 mb-3">
                  {stories.slice(0, 3).map((s) => (
                    <span key={s.id} className="block bg-[#F9F5ED]/80 rounded-lg px-3 py-2.5">
                      <span className="font-comfortaa text-ink text-[13px] leading-relaxed line-clamp-2">"{s.text}"</span>
                    </span>
                  ))}
                </span>
                <span className="mt-auto font-handwriting text-green-deep text-2xl">you're not the only one</span>
              </button>
            </div>
          </div>

          {/* Proof row */}
          <div className="max-w-5xl mx-auto mt-10 grid sm:grid-cols-[224px_minmax(0,1fr)] gap-6 items-start">
            <div>
              <Eyebrow className="text-xl sm:text-2xl">proof this helped</Eyebrow>
              <div className="bg-[#F9F5ED] border border-line/60 rounded-xl shadow-card overflow-hidden">
                <div className="bg-[#46744F] px-4 py-2 flex items-center justify-between">
                  <span className="font-comfortaa font-bold text-[#F9F5ED] text-xs uppercase tracking-wider">Field Notes</span>
                  <span className="font-handwriting text-[#F9F5ED] text-sm">2025–2026</span>
                </div>
                <dl className="px-4 py-3 flex flex-col gap-2 border-b border-dashed border-line/60">
                  {[{ target: 26, lbl: 'schools reached' }, { target: 720, lbl: 'workshop attendees' }].map((item) => (
                    <div key={item.lbl} className="flex justify-between items-baseline gap-3">
                      <dt className="font-comfortaa text-xs text-ink-muted">{item.lbl}</dt>
                      <dd className="font-comfortaa font-bold text-ink text-lg tabular-nums"><CountUp target={item.target} /></dd>
                    </div>
                  ))}
                </dl>
                <div className="px-4 py-3 bg-[#9FD89C]/20">
                  <p className="font-comfortaa text-xs text-ink-muted mb-1 uppercase tracking-wider">avg. anxiety score</p>
                  <div className="flex items-center justify-between">
                    <span className="font-comfortaa font-bold text-ink text-base tabular-nums">3.95 → 3.32</span>
                    <span className="font-handwriting text-ink-muted text-sm">after reflection</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-8">
              <div className="hidden sm:block">
                <Eyebrow className="text-xl sm:text-2xl">anonymous student notes</Eyebrow>
                <div className="flex flex-wrap gap-4 pt-1">
                  <StickyNote text="I thought everyone else had it figured out. They didn't." rotate="1.2deg" color="bg-[#9FD89C]/50" className="w-[200px]" />
                  <StickyNote text="Sleeping before midnight felt rebellious." rotate="-1.5deg" color="bg-[#FEE188]/70" className="w-[200px]" />
                  <StickyNote text="Rest isn't a reward I have to earn." rotate="1.8deg" color="bg-[#FFD1BD]/70" className="w-[200px] hidden md:block" />
                </div>
              </div>

              <dl className="grid sm:grid-cols-3 gap-3">
                {fieldStats.map((item) => (
                  <div key={item.stat} className="flex flex-col bg-[#F9F5ED] border border-line/60 rounded-xl shadow-card px-4 py-3">
                    <dt className="font-comfortaa font-bold text-ink text-sm leading-snug">{item.stat}</dt>
                    <dd className="font-comfortaa text-[11px] text-ink-muted leading-snug mt-auto pt-2">Source: {item.source}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <div className="pb-4">
        <SiteBanners />
      </div>

      {/* ── HOW IT WORKS ── */}
      <section className="dfm-section">
        <motion.div className="dfm-container grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-10 lg:gap-16 max-w-5xl" {...reveal}>
          <div className="lg:sticky lg:top-28 self-start">
            <Eyebrow>how it works</Eyebrow>
            <h2 className="dfm-h2 mb-4">A path, not a checklist.</h2>
            <p className="dfm-lead max-w-sm mb-6">Five small steps. Do all of them, or just the one you need today.</p>
            <div className="flex items-center gap-4">
              <StickyNote text="2 minutes. That's all." rotate="-3deg" color="bg-[#FFD1BD]/60" className="w-fit" />
              <DfmIconSlot variant="notebook" size="md" className="hidden sm:block" />
            </div>
          </div>

          <ol className="relative flex flex-col gap-4">
            <span className="absolute left-6 top-6 bottom-6 w-0.5 bg-[#9FD89C]/50" aria-hidden="true" />
            {steps.map(({ icon: Icon, dot, title, body, cta, to }, i) => (
              <li key={title} className="relative flex items-start gap-4 sm:gap-5">
                <span className={`relative z-10 flex-shrink-0 w-12 h-12 rounded-full ${dot} border-4 border-[#F9F5ED] flex items-center justify-center`}>
                  <Icon size={18} className={i === steps.length - 1 ? 'text-[#F9F5ED]' : 'text-green-deep'} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0 bg-paper border border-line/50 rounded-2xl p-5">
                  <p className="font-comfortaa text-xs font-bold uppercase tracking-widest text-ink-muted mb-1">Step {i + 1}</p>
                  <h3 className="dfm-h3 mb-1">{title}</h3>
                  <p className="dfm-body mb-3">{body}</p>
                  <button type="button" onClick={() => go(`step_${i + 1}`, to)} className="dfm-link group">
                    {cta} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </motion.div>
      </section>

      {/* ── BEFORE IT BREAKS ── */}
      <section id="before-it-breaks-section" className="dfm-section bg-[#46744F] relative overflow-hidden scroll-mt-16">
        <div className="absolute inset-0 bg-grid opacity-[0.07] pointer-events-none" aria-hidden="true" />
        <Star className="absolute top-10 right-[8%] text-[#FEE188] animate-float opacity-35 pointer-events-none" size={26} fill="#FEE188" aria-hidden="true" />

        <motion.div className="dfm-container relative grid lg:grid-cols-[minmax(0,1fr)_360px] gap-10 lg:gap-16 items-center max-w-5xl" {...reveal}>
          <div>
            <p className="dfm-eyebrow mb-3 !text-[#F9F5ED]">a dear future me interactive story</p>
            <h2 className="font-comfortaa font-bold text-[#F9F5ED] text-4xl sm:text-5xl leading-tight tracking-tight mb-5">Before It Breaks</h2>
            <p className="font-comfortaa text-[#F9F5ED] text-lg leading-relaxed mb-5 max-w-md">
              Play through a semester where every choice about classes, sleep, friends and rest moves your well-being meters in real time.
            </p>
            <p className="font-handwriting text-[#F9F5ED] text-xl leading-snug mb-8 max-w-md">
              It doesn't tell you the right answer. It shows you what happens when you choose.
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={openBeforeItBreaks}
              className="!bg-[#FEE188] !border-[#FEE188] !text-[#3a5c42] hover:!bg-[#fad96a] hover:!border-[#fad96a]"
            >
              Enter the Semester <ArrowUpRight size={18} aria-hidden="true" />
            </Button>
          </div>

          <div>
            <p className="dfm-eyebrow mb-3 !text-[#F9F5ED] flex items-center gap-1.5"><Pencil size={14} aria-hidden="true" /> try a choice</p>
            <div className="bg-[#F9F5ED] rounded-3xl p-5 sm:p-6 shadow-[0_12px_48px_rgba(0,0,0,0.25)]">
              <div className="flex flex-col gap-3 mb-5">
                <MiniMeter label="Social" value={meters.social} barColor="bg-[#FFD1BD]" />
                <MiniMeter label="Mental" value={meters.mental} barColor="bg-[#FEE188]" />
                <MiniMeter label="Physical" value={meters.physical} barColor="bg-[#B7E3FF]" />
              </div>
              <p className="bg-[#9FD89C]/15 rounded-xl p-3 mb-4 text-center font-handwriting text-ink text-lg leading-snug">
                Course registration glows on your laptop. How much are you loading onto this year?
              </p>
              <div className="flex flex-col gap-2" role="group" aria-label="Course load">
                {gameChoices.map((choice, i) => (
                  <button
                    key={choice.label}
                    type="button"
                    aria-pressed={gameChoice === i}
                    onClick={() => setGameChoice(i)}
                    className={`min-h-11 border-2 rounded-xl px-4 text-sm font-comfortaa font-bold transition-colors
                      ${gameChoice === i ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]' : 'border-[#9FD89C] text-ink hover:border-[#46744F] hover:bg-[#9FD89C]/15'}`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-center font-handwriting text-ink-muted text-base min-h-6" aria-live="polite">
                {gameChoice !== null ? "Notice how the meters shifted. That's you, on paper." : ''}
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── COMMUNITY NOTES (only when live notes exist) ── */}
      {communityNotes.length > 0 && (
        <section className="dfm-section">
          <motion.div className="dfm-container max-w-5xl" {...reveal}>
            <div className="flex items-end justify-between gap-6 mb-10">
              <div className="max-w-lg">
                <Eyebrow>from the community</Eyebrow>
                <h2 className="dfm-h2 mb-3">You're not the only one.</h2>
                <p className="dfm-lead">Anonymous reflections from other students.</p>
              </div>
              <DfmIconSlot variant="glue" size="md" className="hidden sm:block mb-1" />
            </div>

            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 [&>*:nth-child(n+4)]:hidden sm:[&>*:nth-child(n+4)]:block">
              {communityNotes.map((note, i) => (
                <StickyNote
                  key={i}
                  text={`"${note}"`}
                  rotate={noteTilts[i % noteTilts.length]}
                  color={noteColors[i % noteColors.length]}
                  className="mb-5 break-inside-avoid"
                />
              ))}
            </div>

            <button type="button" onClick={() => go('community_stories', '/stories')} className="dfm-link group mt-4">
              Read all stories <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </motion.div>
        </section>
      )}

      {/* ── FINAL CTA ── */}
      <section className="dfm-section bg-[#FEE188]/15 border-t border-[#FEE188]/40">
        <div className="dfm-container max-w-5xl flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="min-w-0">
            <p className="dfm-eyebrow mb-3">a note from us</p>
            <h2 className="dfm-h2 mb-4 max-w-md">Write to the version of yourself who made it through.</h2>
            <p className="font-handwriting text-ink-muted text-xl leading-snug max-w-sm">
              You don't need to have it figured out. You just need five minutes and a little honesty.
            </p>
          </div>
          <div className="flex flex-col items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <Button variant="primary" size="lg" onClick={() => go('final_check_in', '/check-in')}>
              Start Your Reflection
            </Button>
            <button type="button" onClick={() => go('final_sign_up', '/sign-up')} className="dfm-link justify-center">
              Create a free account to save your work
            </button>
          </div>
        </div>
      </section>

    </PageWrapper>
  );
}
