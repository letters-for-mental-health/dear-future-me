import { useState, useEffect } from 'react';
import { Star, ChevronDown, ArrowUpRight } from 'lucide-react';
import { motion, useSpring } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { AvatarSlot } from '../components/ui/AvatarSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import { BEFORE_IT_BREAKS_URL, gameChoices } from '../data';

interface HealthMeterProps {
  label: string;
  value: number;
  color: string;
  bgColor: string;
}

// Springs scaleX (not width) so the bar animates on the compositor.
function HealthMeter({ label, value, color, bgColor }: HealthMeterProps) {
  const scale = useSpring(0, { stiffness: 80, damping: 18 });
  useEffect(() => { scale.set(value / 100); }, [value, scale]);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-center text-xs font-comfortaa">
        <span className="font-bold text-ink">{label}</span>
        <span className="text-ink-muted tabular-nums">{value}%</span>
      </div>
      <div className={`w-full h-2.5 rounded-full overflow-hidden ${bgColor}`} role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <motion.div className={`h-full w-full rounded-full origin-left ${color}`} style={{ scaleX: scale }} />
      </div>
    </div>
  );
}

const featureCards = [
  {
    title: 'Built from real student data',
    description: 'Scenarios drawn from 1,109 survey responses about academic pressure, burnout, and what students actually face.',
    accent: 'bg-[#FEE188]/30 border-[#FEE188]',
  },
  {
    title: 'Dynamic well-being meters',
    description: 'Watch your social, mental, and physical health respond to every choice in real time.',
    accent: 'bg-[#9FD89C]/25 border-[#9FD89C]',
  },
  {
    title: 'Reflection after every choice',
    description: 'Pause and ask: why did I choose that? What does that say about what I value right now?',
    accent: 'bg-[#B7E3FF]/30 border-[#B7E3FF]',
  },
];

export function BeforeItBreaksPage() {
  const [selected, setSelected] = useState<number | null>(null);
  const openSimulator = () => window.open(BEFORE_IT_BREAKS_URL, '_blank', 'noopener,noreferrer');

  const currentStats = selected !== null
    ? { social: gameChoices[selected].social, mental: 100 - gameChoices[selected].stress, physical: gameChoices[selected].energy }
    : { social: 70, mental: 65, physical: 75 };

  return (
    <PageWrapper>

      {/* Hero */}
      <section className="dfm-container relative pt-16 sm:pt-20 pb-12 text-center">
        <Star className="absolute top-10 right-[8%] text-[#FEE188] animate-float opacity-50 pointer-events-none" size={26} fill="#FEE188" aria-hidden="true" />

        <p className="dfm-eyebrow mb-3">a Dear Future Me interactive story</p>
        <h1 className="dfm-h1 sm:text-6xl mb-5">Before It Breaks</h1>
        <p className="dfm-lead max-w-2xl mx-auto mb-4">
          Play through a semester where every choice about classes, sleep, friends and self-care
          shapes your well-being in real time.
        </p>
        <p className="font-handwriting text-ink-muted text-2xl max-w-xl mx-auto mb-8">
          It doesn't tell you the right answer. It shows you what happens when you choose.
        </p>
        <Button variant="primary" size="lg" onClick={openSimulator}>
          Enter the Semester <ArrowUpRight size={18} aria-hidden="true" />
        </Button>
      </section>

      {/* Game preview */}
      <section className="dfm-container max-w-5xl pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">

          {/* Game card */}
          <div>
            <p className="dfm-eyebrow mb-3">try a choice</p>
            <div className="bg-[#F9F5ED] border-2 border-[#46744F] rounded-3xl p-5 sm:p-6 shadow-card">
              <div className="flex flex-col gap-3 mb-6">
                <HealthMeter label="Social" value={currentStats.social} color="bg-[#FFD1BD]" bgColor="bg-[#FFD1BD]/25" />
                <HealthMeter label="Mental" value={currentStats.mental} color="bg-[#FEE188]" bgColor="bg-[#FEE188]/25" />
                <HealthMeter label="Physical" value={currentStats.physical} color="bg-[#B7E3FF]" bgColor="bg-[#B7E3FF]/25" />
              </div>

              <div className="flex justify-center mb-5">
                <AvatarSlot size="md" animated />
              </div>

              <p className="bg-[#9FD89C]/15 rounded-2xl p-4 mb-5 text-center font-handwriting text-ink text-xl leading-snug">
                Course registration glows on your laptop. How much are you loading onto this year?
              </p>

              <div className="flex flex-col gap-2.5" role="group" aria-label="Course load">
                {gameChoices.map((choice, i) => (
                  <button
                    key={choice.label}
                    type="button"
                    aria-pressed={selected === i}
                    onClick={() => setSelected(i)}
                    className={`min-h-12 border-2 rounded-2xl px-4 text-sm font-comfortaa font-bold transition-colors
                      ${selected === i
                        ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F]'
                        : 'border-[#9FD89C] text-ink hover:bg-[#9FD89C]/20 hover:border-[#46744F]'
                      }`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>

              <p className="mt-4 text-center font-handwriting text-ink-muted text-lg min-h-7" aria-live="polite">
                {selected !== null ? "Notice how the meters shifted. That's you, on paper." : ''}
              </p>
            </div>
          </div>

          {/* Right panel */}
          <div className="flex flex-col gap-6 lg:pt-10">
            <div>
              <h2 className="dfm-h2 mb-3">This isn't about winning school.</h2>
              <p className="dfm-body text-base">
                Before It Breaks doesn't tell you the perfect schedule. It shows that every choice has tradeoffs,
                and that balance is something you can practice before the real semester hits.
              </p>
            </div>

            <ul className="flex flex-col gap-3">
              {featureCards.map((card) => (
                <li key={card.title} className={`rounded-2xl border-2 p-4 ${card.accent}`}>
                  <h3 className="font-comfortaa font-bold text-ink text-sm mb-1">{card.title}</h3>
                  <p className="font-comfortaa text-ink-muted text-sm leading-relaxed">{card.description}</p>
                </li>
              ))}
            </ul>

            <details className="group bg-[#FEE188]/20 border-2 border-[#FEE188] rounded-2xl">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none min-h-12 px-5 font-comfortaa font-bold text-sm text-ink [&::-webkit-details-marker]:hidden">
                How the game works
                <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 font-comfortaa text-ink text-sm leading-relaxed">
                Each semester, you make decisions about classes, sleep, social life, and self-care.
                The meter updates in real time to show how those choices affect your three core
                health areas. At the end you see the full picture, and what you might do differently.
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="dfm-section bg-[#9FD89C]/15 border-t border-[#9FD89C]/30 text-center px-4">
        <h2 className="dfm-h2 mb-3">Ready to see your semester?</h2>
        <p className="font-handwriting text-ink-muted text-2xl mb-8">
          The game is not here to judge you. It's here to help you notice.
        </p>
        <Button variant="primary" size="lg" onClick={openSimulator}>
          Enter the Semester <ArrowUpRight size={18} aria-hidden="true" />
        </Button>
      </section>
    </PageWrapper>
  );
}
