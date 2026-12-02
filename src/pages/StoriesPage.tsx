import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Send, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { StoryCard } from '../components/ui/StoryCard';
import { Button } from '../components/ui/Button';
import { PageWrapper } from '../components/layout/PageWrapper';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import supabase from '../supabase/client';
import { site } from '../site';
import { track } from '../lib/analytics';

const COLORS = ['yellow', 'peach', 'softgreen', 'softblue'] as const;
const ROTATIONS = ['-1deg', '1.5deg', '-0.5deg', '1deg', '-1.5deg', '0.5deg'];

// Letters to Society live on Explore (#society). India also has a nav slot for writing one.
const societyLink = site.id === 'india'
  ? { to: '/society/write', label: 'Write to Society' }
  : { to: '/explore#society', label: 'Go to Letters to Society' };

interface Story {
  id: string;
  text: string;
  tags: string[];
  color: typeof COLORS[number];
  rotation: string;
}

export function StoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loadingStories, setLoadingStories] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [storyText, setStoryText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setLoadingStories(true);
    setFetchError(false);
    async function fetchStories() {
      const { data, error } = await supabase
        .from('testimonials')
        .select('testimonial_id, testimonial_content, tags')
        .eq('is_approved', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to load stories:', error);
        setFetchError(true);
      } else if (data) {
        // ponytail: the table has some exact duplicate rows; hide repeats until the data is cleaned.
        const seen = new Set<string>();
        const unique = data.filter((row) => {
          const key = String(row.testimonial_content ?? '').trim();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setStories(
          unique.map((row, i) => ({
            id: String(row.testimonial_id),
            text: (row.testimonial_content as string) ?? '',
            tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
            color: COLORS[i % COLORS.length],
            rotation: ROTATIONS[i % ROTATIONS.length],
          }))
        );
      }
      setLoadingStories(false);
    }
    fetchStories();
  }, [retryKey]);

  const handleSubmit = async () => {
    if (!storyText.trim()) return;
    setSubmitError('');
    const { error } = await supabase
      .from('testimonials')
      .insert({ testimonial_content: storyText.trim(), is_approved: false });

    if (error) {
      console.error('Failed to submit story:', error);
      setSubmitError('Something went wrong. Please try again.');
    } else {
      track('story_submitted');
      setSubmitted(true);
    }
  };

  return (
    <PageWrapper>
      <div className="dfm-container py-16 sm:py-20">

        <header className="text-center mb-12 sm:mb-16">
          <DfmIconSlot variant="glue" size="md" className="mx-auto mb-4" />
          <p className="dfm-eyebrow mb-3">anonymous · real · yours</p>
          <h1 className="dfm-h1 mb-4">You're not the only one.</h1>
          <p className="dfm-lead max-w-xl mx-auto">
            Real reflections from students navigating pressure, comparison, burnout, and hope. Every story here was written for you.
          </p>
        </header>

        {/* Story wall: CSS columns so notes of different lengths pack without gaps */}
        {loadingStories ? (
          <p className="font-comfortaa text-ink-muted text-center py-12 mb-16" role="status">Loading stories…</p>
        ) : fetchError ? (
          <div className="text-center py-12 mb-16">
            <p className="font-comfortaa text-ink-muted text-base mb-4">Couldn't load stories right now.</p>
            <Button variant="secondary" size="sm" onClick={() => setRetryKey((k) => k + 1)}>Try again</Button>
          </div>
        ) : stories.length === 0 ? (
          <p className="font-comfortaa text-ink-muted text-center py-12 mb-16">No stories yet. Be the first to share.</p>
        ) : (
          <motion.div
            className="columns-1 sm:columns-2 lg:columns-3 gap-6 mb-16 [&>*]:mb-6 [&>*]:break-inside-avoid"
            variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
          >
            {stories.map((story) => (
              <StoryCard key={story.id} text={story.text} tags={story.tags} color={story.color} rotation={story.rotation} />
            ))}
          </motion.div>
        )}

        <div className="max-w-2xl mx-auto flex flex-col gap-6">
          {/* Share a story */}
          <section aria-labelledby="share-heading" className="bg-paper border-2 border-[#9FD89C] rounded-3xl p-6 sm:p-8 shadow-soft">
            <h2 id="share-heading" className="dfm-h3 text-xl mb-1">Share something another student might need to hear.</h2>
            <p className="font-handwriting text-ink-muted text-xl mb-6">
              Anonymous. Honest. No name required. Just what's true for you right now.
            </p>

            {submitted ? (
              <div className="text-center py-6" role="status">
                <div className="w-14 h-14 rounded-full bg-[#9FD89C]/40 border-2 border-[#9FD89C] flex items-center justify-center mx-auto mb-4">
                  <Send size={22} className="text-green-deep" aria-hidden="true" />
                </div>
                <p className="dfm-h3">Thank you for sharing.</p>
                <p className="font-handwriting text-ink-muted text-xl mt-1">Your words will help someone feel less alone.</p>
              </div>
            ) : (
              <>
                <div className="relative mb-4">
                  <div className="absolute left-8 right-8 -top-2 flex justify-between pointer-events-none" aria-hidden="true">
                    <span className="w-12 h-4 rounded-sm bg-[#B7E3FF]/70 border border-white/70 rotate-[-6deg]" />
                    <span className="w-10 h-4 rounded-sm bg-[#FFD1BD]/75 border border-white/70 rotate-[7deg]" />
                  </div>
                  <div className="relative bg-[#FEE188]/85 border border-[#E2C96C] rounded-[1.75rem] px-5 py-5 shadow-[0_14px_28px_rgba(93,142,103,0.12)] focus-within:ring-2 focus-within:ring-[#46744F] focus-within:ring-offset-2 focus-within:ring-offset-paper">
                    <textarea
                      value={storyText}
                      onChange={(e) => setStoryText(e.target.value)}
                      rows={6}
                      aria-labelledby="share-heading"
                      placeholder="Write anonymously…"
                      className="relative z-10 w-full bg-transparent font-handwriting text-ink text-[1.45rem] leading-[1.45] placeholder:text-ink-muted/70 focus:outline-none focus-visible:outline-none resize-none"
                    />
                  </div>
                </div>
                {submitError && (
                  <p className="font-comfortaa text-[#A8432E] text-sm mb-3" role="alert">{submitError}</p>
                )}
                <Button variant="primary" fullWidth onClick={handleSubmit} disabled={!storyText.trim()}>
                  <Send size={16} aria-hidden="true" /> Share Anonymously
                </Button>
              </>
            )}

            <p className="flex items-start gap-2 mt-5 text-xs font-comfortaa text-ink-muted">
              <Shield size={12} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              Stories are reviewed before appearing publicly. No identifying information is collected.
            </p>
          </section>

          {/* Letters to Society pointer */}
          <Link
            to={societyLink.to}
            className="group flex items-center gap-4 bg-[#FEE188]/25 border-2 border-[#FEE188] rounded-2xl p-5 card-hover"
          >
            <span className="w-10 h-10 rounded-xl bg-[#FEE188]/70 flex items-center justify-center flex-shrink-0 text-green-deep" aria-hidden="true">
              <Mail size={18} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block dfm-h3">Letters to Society</span>
              <span className="block dfm-body text-sm">
                Anonymous letters from young people about mental health, school, and what they want to change.
              </span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 font-comfortaa font-bold text-sm text-green-deep whitespace-nowrap">
              {societyLink.label} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
            <ArrowRight size={18} className="sm:hidden text-green-deep flex-shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </PageWrapper>
  );
}
