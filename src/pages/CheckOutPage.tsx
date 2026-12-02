import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { SurveyActionCard } from '../components/ui/SurveyActionCard';
import { Button } from '../components/ui/Button';
import { PageWrapper } from '../components/layout/PageWrapper';
import { POST_SURVEY_URL } from '../data';
import { track } from '../lib/analytics';

export function CheckOutPage() {
  const navigate = useNavigate();
  const [reflection, setReflection] = useState('');
  const [completed, setCompleted] = useState(false);

  const finish = () => {
    track('check_out_completed');
    setCompleted(true);
    window.scrollTo({ top: 0 });
  };

  if (completed) {
    return (
      <PageWrapper>
        <motion.div
          className="max-w-lg mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <div className="w-20 h-20 rounded-full bg-[#9FD89C]/40 border-2 border-[#9FD89C] flex items-center justify-center mx-auto mb-6">
            <Check size={36} className="text-green-deep" aria-hidden />
          </div>
          <h1 className="font-comfortaa font-bold text-green-deep text-3xl mb-3 leading-tight">
            You made space for yourself today.
          </h1>
          <p className="font-handwriting text-ink-muted text-xl mb-2 leading-relaxed">
            That counts. It always did.
          </p>
          <p className="font-comfortaa text-ink-muted text-sm mb-6 max-w-sm mx-auto leading-relaxed">
            Across the 703 students who completed both our before and after surveys, the average
            anxiety score dropped from 3.95 to 3.32. You just added to that.
          </p>
          {reflection.trim() && (
            <div className="mt-4 mb-8 bg-[#FEE188]/30 border-2 border-[#FEE188] rounded-2xl p-5 text-left">
              <p className="font-comfortaa text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">Something you wanted to remember</p>
              <p className="font-handwriting text-ink text-xl leading-relaxed whitespace-pre-wrap break-words">
                "{reflection.trim()}"
              </p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="primary" onClick={() => navigate('/')}>
              Back to Home
            </Button>
            <Button variant="ghost" onClick={() => navigate('/stories')}>
              Read Community Stories
            </Button>
          </div>
        </motion.div>
      </PageWrapper>
    );
  }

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
          <Leaf className="mx-auto text-green-deep mb-4" size={28} aria-hidden />
          <h1 className="font-comfortaa font-bold text-green-deep text-3xl sm:text-4xl mb-4 leading-tight">
            How do you feel now?
          </h1>
          <p className="font-handwriting text-ink-muted text-xl max-w-lg mx-auto leading-relaxed">
            Take one minute to notice what changed since you checked in.
          </p>
        </div>

        {/* Survey action card. Finishing lives below the reflection so nobody skips past it by accident. */}
        <SurveyActionCard
          title="Post-Reflection Check-In"
          description="A few quick questions about how today's reflection landed. Anonymous, honest, and under 2 minutes."
          primaryLabel="Open Post-Reflection Survey"
          onPrimary={() => { track('cta_clicked', { id: 'check_out_survey_open', location: 'check_out' }); window.open(POST_SURVEY_URL, '_blank', 'noopener,noreferrer'); }}
        />

        {/* Optional reflection input */}
        <div className="mt-10 max-w-lg mx-auto">
          <label htmlFor="checkout-reflection" className="block font-comfortaa font-semibold text-ink text-sm mb-1">
            One thing I want to remember is… <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <p id="checkout-reflection-hint" className="font-comfortaa text-ink-muted text-xs mb-3">
            This stays with you. It's not saved or shared anywhere.
          </p>
          <div className="bg-[#F9F5ED] border-2 border-[#9FD89C]/60 rounded-2xl overflow-hidden bg-lined transition-colors focus-within:border-green-deep">
            <textarea
              id="checkout-reflection"
              aria-describedby="checkout-reflection-hint"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              rows={4}
              placeholder="Write something small. Just for you."
              className="block w-full bg-transparent px-5 py-4 font-handwriting text-ink text-xl placeholder:text-[#46744F]/50 focus:outline-none resize-none"
            />
          </div>
          <div className="mt-5">
            <Button variant="secondary" size="lg" fullWidth onClick={finish}>
              Finish check-out
            </Button>
          </div>
        </div>
      </motion.div>
    </PageWrapper>
  );
}
