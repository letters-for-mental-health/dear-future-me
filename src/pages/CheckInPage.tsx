import { useNavigate } from 'react-router-dom';
import { Shield, Eye, Users, SkipForward } from 'lucide-react';
import { motion } from 'framer-motion';
import { SurveyActionCard } from '../components/ui/SurveyActionCard';
import { PageWrapper } from '../components/layout/PageWrapper';
import { PRE_SURVEY_URL } from '../data';
import { track } from '../lib/analytics';

const privacyFeatures = [
  { icon: <Shield size={16} />, text: 'Responses are anonymous. No names, no grades attached.' },
  { icon: <Eye size={16} />, text: 'No judgment, no right answers, no scores.' },
  { icon: <Users size={16} />, text: 'Built on real data from 1,109 students like you.' },
  { icon: <SkipForward size={16} />, text: 'Skip any question you like, or continue as a guest.' },
];

export function CheckInPage() {
  const navigate = useNavigate();

  return (
    <PageWrapper>
      <motion.div
        className="dfm-container max-w-3xl py-12 sm:py-16"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >

        {/* Header */}
        <div className="text-center mb-10">
          <p className="dfm-eyebrow mb-3">step 1 of your journey</p>
          <h1 className="font-comfortaa font-bold text-green-deep text-3xl sm:text-4xl mb-4 leading-tight">
            Before you begin,<br />check in with yourself.
          </h1>
          <p className="font-handwriting text-ink-muted text-xl max-w-xl mx-auto leading-relaxed">
            This is not a test. It's a moment to notice what you're carrying before anything else.
          </p>
        </div>

        {/* Survey action card */}
        <SurveyActionCard
          title="How are you feeling right now?"
          description="A few quick, honest questions before you start. Under 2 minutes. There are no right answers, just you noticing yourself."
          primaryLabel="Open Check-In Survey"
          secondaryLabel="I Finished, Continue"
          onPrimary={() => { track('cta_clicked', { id: 'check_in_survey_open', location: 'check_in' }); window.open(PRE_SURVEY_URL, '_blank', 'noopener,noreferrer'); }}
          onSecondary={() => { track('check_in_completed'); navigate('/explore'); }}
        />

        {/* Privacy card */}
        <div className="mt-8 bg-[#B7E3FF]/30 border-2 border-[#B7E3FF] rounded-2xl p-5 sm:p-6 max-w-lg mx-auto">
          <h2 className="font-comfortaa font-bold text-green-deep text-base mb-4 flex items-center gap-2">
            <Shield size={18} aria-hidden /> Your privacy is protected
          </h2>
          <ul className="flex flex-col gap-2.5">
            {privacyFeatures.map((item) => (
              <li key={item.text} className="flex items-start gap-3 text-sm font-comfortaa text-ink-muted leading-relaxed">
                <span className="text-green-deep flex-shrink-0 mt-0.5" aria-hidden>{item.icon}</span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        {/* Skip note */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate('/explore')}
            className="font-comfortaa text-sm text-ink-muted underline underline-offset-4 hover:text-ink px-3 min-h-11 rounded-lg transition-colors"
          >
            Skip for now and explore activities
          </button>
        </div>
      </motion.div>
    </PageWrapper>
  );
}
