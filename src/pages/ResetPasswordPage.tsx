import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../context/auth-context';
import supabase from '../supabase/client';
import { AFTER_SIGN_IN } from '../site';

const inputCls =
  'w-full bg-[#FFFDF8] border-2 border-[#9FD89C] rounded-xl px-4 py-3 font-comfortaa text-ink text-base sm:text-sm placeholder:text-[#46744F]/50 focus:outline-none focus:border-[#46744F] focus:ring-2 focus:ring-[#46744F]/20 transition-colors';
const labelCls = 'block font-comfortaa font-semibold text-ink text-sm mb-1.5';

// Signed out: send a reset link (it lands back here). Signed in, which is what the
// reset link does: set a new password. Supabase reads the link's token on load.
export function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error } = user
      ? await supabase.auth.updateUser({ password: value })
      : await supabase.auth.resetPasswordForEmail(value, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) setError(error.message);
    else if (user) navigate(AFTER_SIGN_IN);
    else setSent(true);
  };

  if (loading) return null;

  return (
    <PageWrapper>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-[#F9F5ED] border-2 border-[#9FD89C]/60 rounded-3xl px-6 py-8 sm:p-10 shadow-card">
          <h1 className="font-comfortaa font-bold text-[#46744F] text-2xl text-center mb-6">
            {user ? 'Choose a new password' : 'Reset your password'}
          </h1>
          {error && (
            <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-[#FFD1BD]/40 border border-[#FFD1BD] text-[#8a4a2e] font-comfortaa text-sm">
              {error}
            </div>
          )}
          {sent ? (
            <p aria-live="polite" className="font-comfortaa text-sm text-ink text-center">
              If that email has an account, a reset link is on its way. Open it on this device.
            </p>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <label htmlFor="reset-value" className={labelCls}>{user ? 'New password' : 'Email'}</label>
                <input
                  id="reset-value"
                  type={user ? 'password' : 'email'}
                  required
                  minLength={user ? 6 : undefined}
                  autoComplete={user ? 'new-password' : 'email'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className={inputCls}
                />
              </div>
              <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy}>
                {busy ? 'One moment…' : user ? 'Save password' : 'Send reset link'}
              </Button>
            </form>
          )}
          <p className="text-center font-comfortaa text-sm text-ink-muted mt-6">
            <Link to="/sign-in" className="text-[#46744F] font-semibold underline underline-offset-2">Back to sign in</Link>
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
