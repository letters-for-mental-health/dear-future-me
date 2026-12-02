import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenLine, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { StoryCard } from '../ui/StoryCard';
import { FilterChip } from '../ui/FilterChip';
import supabase from '../../supabase/client';
import { track } from '../../lib/analytics';
import { site } from '../../site';

// Same fixed list as WriteToSocietyPage (spec §1).
const TOPICS = ['Mental Health', 'Education System', 'Changes I Want to See', 'Lived Experience', 'Other'] as const;
const COLORS = ['yellow', 'peach', 'softgreen', 'softblue'] as const;
const ROTATIONS = ['-1deg', '1deg', '-0.5deg', '0.5deg'];
const PAGE = 6;
const EXCERPT = 280;

interface Letter {
  id: string;
  topic: string | null;
  content: string;
  created_at: string;
}

const excerpt = (s: string) => (s.length > EXCERPT ? `${s.slice(0, EXCERPT).trimEnd()}…` : s);
const monthYear = (d: string) => new Date(d).toLocaleDateString(site.locale, { month: 'long', year: 'numeric' });

// `asPage`: the feed is the whole page (/society), so it gets the h1 and a solid CTA.
// Otherwise it is a section at the bottom of Explore.
export function SocietyLettersSection({ asPage = false }: { asPage?: boolean }) {
  const [topic, setTopic] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    // Public view exposes only id, topic, content, created_at, edition of approved letters.
    // This edition's letters only: US and India never share a feed.
    let q = supabase
      .from('society_letters_public')
      .select('id, topic, content, created_at')
      .eq('edition', site.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (topic) q = q.eq('topic', topic);
    q.then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        console.error('Failed to load society letters:', error);
        setStatus('error');
      } else {
        setLetters((data ?? []) as Letter[]);
        setStatus('ready');
      }
    });
    return () => { cancelled = true; };
  }, [topic, limit, retryKey]);

  const pickTopic = (t: string | null) => { setTopic(t); setLimit(PAGE); };

  return (
    <section id="society" className={asPage ? '' : 'scroll-mt-20 mt-16 pt-12 border-t border-line/60'} aria-labelledby="society-heading">
      <div className={`text-center ${asPage ? 'mb-10' : 'mb-8'}`}>
        {asPage ? (
          <h1 id="society-heading" className="dfm-h1 mb-4 text-balance">Letters to Society</h1>
        ) : (
          <>
            <p className="dfm-eyebrow mb-3">letters to society</p>
            <h2 id="society-heading" className="dfm-h2 mb-3">
              What would you tell everyone?
            </h2>
          </>
        )}
        <p className="dfm-lead max-w-xl mx-auto mb-6 text-pretty">
          Students write anonymous letters about mental health, school, and the changes they want to see. Read a few, or write one yourself.
        </p>
        <Link
          to="/society/write"
          onClick={() => track('explore_item_clicked', { item: asPage ? 'society_page_write' : 'society_write' })}
          className={`inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded-full border-2 border-green-deep font-comfortaa font-bold text-[15px] ${
            asPage ? 'bg-green-deep text-cream shadow-soft hover:bg-[#3F6B49] hover:border-[#3F6B49] active:scale-[0.98] transition-[background-color,transform] duration-150' : 'text-ink hover:bg-green-deep/10 transition-colors'
          }`}
        >
          {asPage && <PenLine size={16} aria-hidden />}
          Write a letter to society
        </Link>
        <p className="mt-3 font-comfortaa text-xs text-ink-muted">
          <Shield size={12} aria-hidden className="inline -mt-0.5 mr-1" />Your name never appears. A moderator reads every letter before it's posted here.
        </p>
      </div>

      <div
        className={`flex gap-2 mb-8 ${asPage ? '-mx-4 px-4 py-1 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0 [&>*]:whitespace-nowrap sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center' : 'flex-wrap justify-center'}`}
        role="group"
        aria-label="Filter letters by topic"
      >
        <FilterChip label="All" active={topic === null} onClick={() => pickTopic(null)} />
        {TOPICS.map((t) => (
          <FilterChip key={t} label={t} active={topic === t} onClick={() => pickTopic(t)} />
        ))}
      </div>

      {status === 'loading' && letters.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6" aria-busy="true" aria-label="Loading letters">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-[#9FD89C]/15 border border-white/60 animate-pulse" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="text-center py-8">
          <p className="dfm-body mb-3">We couldn't load the letters.</p>
          <button
            onClick={() => setRetryKey((k) => k + 1)}
            className="dfm-link underline"
          >
            Try again
          </button>
        </div>
      )}

      {status !== 'error' && letters.length === 0 && status === 'ready' && (
        <p className="text-center font-handwriting text-ink-muted text-xl py-8">
          {topic ? 'Nobody has written about this yet.' : 'No letters here yet. Yours could be the first one.'}
        </p>
      )}

      {status !== 'error' && letters.length > 0 && (
        <>
          <motion.div
            key={topic ?? 'all'}
            className={`grid grid-cols-1 sm:grid-cols-2 items-start gap-6 transition-opacity ${status === 'loading' ? 'opacity-60' : ''}`}
            variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            initial="hidden"
            animate="visible"
          >
            {letters.map((l, i) => (
              <StoryCard
                key={l.id}
                text={excerpt(l.content)}
                tags={[...(l.topic ? [l.topic] : []), `Anonymous • ${monthYear(l.created_at)}`]}
                color={COLORS[i % COLORS.length]}
                rotation={ROTATIONS[i % ROTATIONS.length]}
              />
            ))}
          </motion.div>
          {letters.length === limit && (
            <div className="text-center mt-8">
              <button
                onClick={() => setLimit((n) => n + PAGE)}
                disabled={status === 'loading'}
                className="min-h-10 px-5 rounded-full border-2 border-[#9FD89C] bg-[#9FD89C]/25 text-ink font-comfortaa font-bold text-sm hover:bg-[#9FD89C]/40 transition-colors disabled:opacity-50"
              >
                Show more letters
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
