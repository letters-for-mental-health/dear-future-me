import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, Shield, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { LogoSlot } from '../components/ui/LogoSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../context/auth-context';
import { track } from '../lib/analytics';
import { AFTER_SIGN_IN, GUEST_START } from '../site';

// Google sign-up is off: the Google provider isn't enabled in prod Supabase yet.
// Flip to true once the Supabase Google provider is configured.
const GOOGLE_AUTH_ENABLED = false;

const inputCls =
  'w-full bg-[#FFFDF8] border-2 border-[#9FD89C] rounded-xl px-4 py-3 font-comfortaa text-ink text-base sm:text-sm placeholder:text-[#46744F]/50 focus:outline-none focus:border-[#46744F] focus:ring-2 focus:ring-[#46744F]/20 transition-colors';
const labelCls = 'block font-comfortaa font-semibold text-ink text-sm mb-1.5';

export function SignUpPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const next = (state as { from?: string } | null)?.from ?? AFTER_SIGN_IN;
  const { signUp, signInWithGoogle } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signUp(email, password, name);
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      track('sign_up_completed', { method: 'email' });
      navigate(next);
    }
  };

  return (
    <PageWrapper>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 sm:py-12 relative overflow-hidden">
        <Star aria-hidden className="absolute top-12 right-16 text-[#FEE188] animate-float opacity-40" size={26} fill="#FEE188" />
        <Star aria-hidden className="absolute bottom-16 left-12 text-[#FEE188] animate-float-slow opacity-35" size={18} fill="#FEE188" />

        <motion.div
          className="w-full max-w-md bg-[#F9F5ED] border-2 border-[#9FD89C]/60 rounded-3xl px-6 py-8 sm:p-10 shadow-card relative z-10"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <div className="flex justify-center mb-6">
            <LogoSlot size="lg" />
          </div>

          <h1 className="font-comfortaa font-bold text-[#46744F] text-2xl text-center mb-2 leading-snug">
            Create a space to save<br />your reflections.
          </h1>
          <p className="font-handwriting text-ink-muted text-lg text-center mb-8">
            A small corner of the internet that's yours.
          </p>

          {error && (
            <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-[#FFD1BD]/40 border border-[#FFD1BD] text-[#8a4a2e] font-comfortaa text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="signup-name" className={labelCls}>
                Name or nickname <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What should we call you?"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="signup-email" className={labelCls}>Email</label>
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="signup-password" className={labelCls}>Password</label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  aria-describedby="signup-password-hint"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-ink-muted hover:text-[#46744F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p id="signup-password-hint" className="font-comfortaa text-xs text-ink-muted mt-1.5">At least 6 characters.</p>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading} className="mt-2">
              {loading ? 'Creating account…' : 'Create Account'}
            </Button>
          </form>

          {GOOGLE_AUTH_ENABLED && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-[#9FD89C]/40" />
                <span className="font-comfortaa text-xs text-ink-muted">or</span>
                <div className="flex-1 h-px bg-[#9FD89C]/40" />
              </div>

              <Button variant="ghost" size="lg" fullWidth onClick={signInWithGoogle}>
                Continue with Google
              </Button>
            </>
          )}

          <div className="flex items-start gap-2 mt-5 text-xs font-comfortaa text-ink-muted">
            <Shield size={12} className="mt-0.5 flex-shrink-0" aria-hidden />
            <span>You can use Dear Future Me without sharing personal details.</span>
          </div>

          <p className="text-center font-comfortaa text-sm text-ink-muted mt-5">
            Already have an account?{' '}
            <Link to="/sign-in" state={state} className="text-[#46744F] font-semibold underline underline-offset-2">
              Sign In
            </Link>
          </p>

          <div className="text-center mt-3">
            <button
              type="button"
              onClick={() => navigate(GUEST_START)}
              className="font-comfortaa text-sm text-ink-muted hover:text-[#46744F] underline underline-offset-2 rounded px-3 min-h-11 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F]"
            >
              Continue as Guest
            </button>
          </div>
        </motion.div>
      </div>
    </PageWrapper>
  );
}
