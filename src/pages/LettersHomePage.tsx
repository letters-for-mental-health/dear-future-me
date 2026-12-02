import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { PageWrapper } from '../components/layout/PageWrapper';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { CrisisNote } from '../site/CrisisNote';
import { track } from '../lib/analytics';
import type { SiteConfig } from '../site';

type Home = Extract<SiteConfig['home'], { layout: 'letters' }>;

const ease = [0.23, 1, 0.32, 1] as const;

// Home for editions built around the two letter features (site.home.layout 'letters').
// All copy comes from the edition config.
export function LettersHomePage({ home }: { home: Home }) {
  const doors = [
    {
      id: 'self',
      to: '/letters',
      icon: 'notebook' as const,
      tint: 'bg-[#FEE188]/25 border-[#FEE188] hover:border-[#e9c95a]',
      ...home.self,
    },
    {
      id: 'society',
      to: '/society',
      icon: 'glue' as const,
      tint: 'bg-[#B7E3FF]/25 border-[#B7E3FF] hover:border-[#8fcdf3]',
      ...home.society,
    },
  ];

  return (
    <PageWrapper>
      <section className="dfm-container max-w-4xl pt-14 pb-16 sm:pt-20 sm:pb-24">
        <motion.div
          className="max-w-2xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <p className="font-handwriting text-green-deep text-3xl sm:text-4xl mb-3">{home.greeting}</p>
          <h1 className="font-comfortaa font-bold text-green-deep text-[2.5rem] sm:text-6xl leading-[1.08] tracking-tight text-balance mb-6">
            {home.title}
          </h1>
          <p className="dfm-lead max-w-xl text-pretty">{home.lead}</p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-4 sm:gap-5 mt-12 sm:mt-16">
          {doors.map((d, i) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease, delay: 0.08 + i * 0.06 }}
            >
              <Link
                to={d.to}
                onClick={() => track('cta_clicked', { id: `home_${d.id}`, location: 'letters_home' })}
                className={`group flex flex-col h-full border-2 rounded-3xl p-6 sm:p-8 card-hover transition-colors ${d.tint}`}
              >
                <DfmIconSlot variant={d.icon} size="md" className="mb-6" />
                <h2 className="dfm-h2 !text-[1.75rem] sm:!text-3xl mb-3">{d.title}</h2>
                <p className="dfm-body text-base mb-8 text-pretty">{d.body}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 font-comfortaa font-bold text-[15px] text-ink">
                  {d.cta}
                  <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>

        <aside
          aria-label="Need to talk to someone now?"
          className="mt-12 sm:mt-16 flex items-start gap-4 bg-paper border border-line/60 rounded-2xl p-5 sm:p-6"
        >
          <span className="flex-shrink-0 w-10 h-10 rounded-full bg-[#9FD89C]/30 flex items-center justify-center text-green-deep" aria-hidden>
            <Phone size={18} />
          </span>
          <p className="font-comfortaa text-ink text-sm sm:text-[15px] leading-relaxed">
            <CrisisNote />
          </p>
        </aside>
      </section>
    </PageWrapper>
  );
}
