import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Mic, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { site } from '../../site';
import { track } from '../../lib/analytics';

// Bump a key's suffix to re-show a banner after its message changes.
const KEYS = { society: 'dfm-banner-society-v1', voice: 'dfm-banner-voice-v1' } as const;
type BannerId = keyof typeof KEYS;

function isDismissed(id: BannerId) {
  try { return localStorage.getItem(KEYS[id]) === '1'; } catch { return false; }
}

// Landing-page announcement banners. Rendered once by LandingPage; each banner
// gates itself on `site.features`, so LandingPage never needs to know which edition it is.
export function SiteBanners() {
  const [hidden, setHidden] = useState<Record<BannerId, boolean>>(() => ({
    society: !site.features.societyLettersBanner || isDismissed('society'),
    voice: !site.features.voiceAppBanner || isDismissed('voice'),
  }));

  const dismiss = (id: BannerId) => {
    try { localStorage.setItem(KEYS[id], '1'); } catch { /* private mode: dismiss for this visit only */ }
    setHidden((h) => ({ ...h, [id]: true }));
  };

  // Views counted once per mount, for banners that were actually shown.
  useEffect(() => {
    if (!hidden.society) track('banner_viewed', { banner: 'society_letters' });
    if (!hidden.voice) track('banner_viewed', { banner: 'voice_app' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial visibility only; dismissals aren't views
  }, []);

  if (hidden.society && hidden.voice) return null;

  return (
    <div className="dfm-container">
    <div className="max-w-3xl mx-auto flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {!hidden.society && (
          <Banner
            key="society"
            tone="bg-[#FEE188]/30 border-[#FEE188]"
            iconBg="bg-[#FEE188]/70"
            icon={<Mail size={16} />}
            title="Letters to Society"
            body="Say something to the world, anonymously. Read letters from other students or write your own."
            action={
              <Link
                to="/explore#society"
                onClick={() => track('banner_clicked', { banner: 'society_letters' })}
                className="inline-flex items-center gap-1 min-h-11 font-comfortaa font-semibold text-sm text-green-deep underline underline-offset-4 hover:gap-2 transition-all whitespace-nowrap"
              >
                Go to letters <ArrowRight size={14} aria-hidden />
              </Link>
            }
            onDismiss={() => dismiss('society')}
          />
        )}
        {!hidden.voice && (
          <Banner
            key="voice"
            tone="bg-[#B7E3FF]/25 border-[#B7E3FF]"
            iconBg="bg-[#B7E3FF]/70"
            icon={<Mic size={16} />}
            title="Voice-enabled iOS app prototype built at Hack with VoiceOS (August 2026)"
            body="App Store release coming soon."
            onDismiss={() => dismiss('voice')}
          />
        )}
      </AnimatePresence>
    </div>
    </div>
  );
}

interface BannerProps {
  tone: string;
  iconBg: string;
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
  onDismiss: () => void;
}

function Banner({ tone, iconBg, icon, title, body, action, onDismiss }: BannerProps) {
  return (
    <motion.aside
      aria-label={title}
      className={`relative flex items-start gap-3 border-2 rounded-2xl pl-4 pr-12 py-3 ${tone}`}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: -12, paddingTop: 0, paddingBottom: 0, borderWidth: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-[#46744F] ${iconBg}`} aria-hidden>
        {icon}
      </div>
      <div className="flex-1 min-w-0 sm:flex sm:items-center sm:gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-comfortaa font-bold text-ink text-sm leading-snug">{title}</p>
          <p className="font-comfortaa text-ink-muted text-[13px] leading-relaxed">{body}</p>
        </div>
        {action && <div className="mt-1.5 sm:mt-0">{action}</div>}
      </div>
      <button
        onClick={onDismiss}
        aria-label={`Dismiss: ${title}`}
        className="absolute top-0 right-0 w-11 h-11 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-white/50 transition-colors"
      >
        <X size={14} />
      </button>
    </motion.aside>
  );
}
