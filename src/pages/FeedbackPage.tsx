import { useState } from 'react';
import { Send, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import supabase from '../supabase/client';
import { track } from '../lib/analytics';

const categories = [
  { id: 'liked', label: 'Something I liked', placeholder: 'What worked really well for you?', accent: 'border-[#9FD89C] bg-[#9FD89C]/10' },
  { id: 'confused', label: 'Something that confused me', placeholder: 'What felt unclear or hard to navigate?', accent: 'border-[#FEE188] bg-[#FEE188]/10' },
  { id: 'wish', label: 'Something I wish existed', placeholder: 'What would make this more helpful?', accent: 'border-[#B7E3FF] bg-[#B7E3FF]/15' },
  { id: 'story', label: 'A story I want to share', placeholder: 'Tell us something that might help others...', accent: 'border-[#FFD1BD] bg-[#FFD1BD]/15' },
  { id: 'bug', label: 'Bug or technical issue', placeholder: 'What went wrong? Where?', accent: 'border-[#46744F]/30 bg-[#46744F]/5' },
];

export function FeedbackPage() {
  const [activeCategory, setActiveCategory] = useState('liked');
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const currentCategory = categories.find((c) => c.id === activeCategory)!;

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setError('');
    setLoading(true);
    const { error: insertError } = await supabase
      .from('feedback')
      .insert({ feedback_content: text.trim(), category: activeCategory });
    setLoading(false);

    if (insertError) {
      console.error('Failed to submit feedback:', insertError);
      setError('Something went wrong. Please try again.');
    } else {
      track('feedback_submitted', { category: activeCategory });
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <PageWrapper>
        <div className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center" role="status">
          <div className="w-20 h-20 rounded-full bg-[#9FD89C]/40 border-2 border-[#9FD89C] flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={36} className="text-green-deep" aria-hidden="true" />
          </div>
          <h1 className="dfm-h2 mb-3">Thank you for your feedback.</h1>
          <p className="font-handwriting text-ink-muted text-2xl mb-8 leading-snug">
            Every note you share helps us build something more useful,
            more honest, and more human.
          </p>
          <Button variant="secondary" onClick={() => { setSubmitted(false); setText(''); setError(''); }}>
            Submit Another
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 sm:py-20">

        <header className="text-center mb-10">
          <DfmIconSlot variant="pencil" size="md" className="mx-auto mb-4" />
          <p className="dfm-eyebrow mb-3">we actually read these</p>
          <h1 className="dfm-h1 text-balance mb-4">Help us make this softer, safer, and more useful.</h1>
          <p className="dfm-lead max-w-md mx-auto">
            Your feedback shapes the next version of Dear Future Me. Every message helps.
          </p>
        </header>

        <form
          className={`border-2 rounded-3xl p-5 sm:p-8 transition-colors ${currentCategory.accent}`}
          onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        >
          <fieldset className="mb-6">
            <legend className="font-comfortaa font-bold text-xs uppercase tracking-widest text-ink-muted mb-3">
              What kind of feedback?
            </legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <label key={cat.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={cat.id}
                    checked={activeCategory === cat.id}
                    onChange={() => { setActiveCategory(cat.id); setError(''); }}
                    className="peer sr-only"
                  />
                  <span className="inline-flex items-center min-h-10 px-4 rounded-full text-sm font-comfortaa font-bold border-2 transition-colors
                    bg-[#F9F5ED] text-ink border-[#9FD89C] hover:border-[#46744F]
                    peer-checked:bg-[#46744F] peer-checked:text-[#F9F5ED] peer-checked:border-[#46744F]
                    peer-focus-visible:ring-2 peer-focus-visible:ring-[#46744F] peer-focus-visible:ring-offset-2">
                    {cat.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label htmlFor="feedback-text" className="block dfm-h3 mb-1">{currentCategory.label}</label>
          <p id="feedback-hint" className="font-handwriting text-ink-muted text-xl mb-4">
            Honest and specific is most helpful. Short is fine too.
          </p>
          <div className="bg-[#F9F5ED] border-2 border-[#9FD89C]/60 rounded-2xl overflow-hidden bg-lined mb-5 focus-within:border-[#46744F]">
            <textarea
              id="feedback-text"
              aria-describedby="feedback-hint"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder={currentCategory.placeholder}
              className="w-full bg-transparent px-5 py-4 font-handwriting text-ink text-xl placeholder:text-ink-muted/70 focus:outline-none focus-visible:outline-none resize-none"
            />
          </div>
          {error && (
            <p className="font-comfortaa text-[#A8432E] text-sm mb-3" role="alert">{error}</p>
          )}
          <Button type="submit" variant="primary" size="lg" fullWidth disabled={!text.trim() || loading}>
            <Send size={16} aria-hidden="true" />
            {loading ? 'Sending…' : 'Send Feedback'}
          </Button>
        </form>
      </div>
    </PageWrapper>
  );
}
