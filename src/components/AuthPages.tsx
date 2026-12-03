import { useEffect, useState, type FormEvent } from 'react';
import { Compass, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import type { PageId, User } from '../types';
import { apiRequest, setAuthToken } from '../lib/api';

interface AuthPagesProps {
  mode: 'login' | 'signup';
  onNavigate: (page: PageId) => void;
  onAuthSuccess: (user: User, isNewRegistration?: boolean) => void;
  onDemoSignIn: () => void;
  demoLoading: boolean;
  demoError?: string;
  sessionNotice?: string;
}

export function AuthPages({
  mode,
  onNavigate,
  onAuthSuccess,
  onDemoSignIn,
  demoLoading,
  demoError,
  sessionNotice,
}: AuthPagesProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password reset state
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState('');

  useEffect(() => {
    setError('');
    setResetMode(false);
    setResetMessage('');
    setPreviewResetCode('');
  }, [mode]);

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName: fullName.trim(), email: cleanEmail, password }),
        });
        setAuthToken(res.token);
        onAuthSuccess(res.user, true);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        setAuthToken(res.token);
        onAuthSuccess(res.user, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestReset(e: FormEvent) {
    e.preventDefault();
    setError('');
    setResetMessage('');
    const clean = resetEmail.trim();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setError('Please enter a valid email address for password reset.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; previewResetCode?: string }>('/api/auth/request-reset', {
        method: 'POST',
        body: JSON.stringify({ email: clean }),
      });
      setResetMessage(res.message);
      setPreviewResetCode(res.previewResetCode || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request reset.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmReset(e: FormEvent) {
    e.preventDefault();
    setError('');
    const clean = resetEmail.trim();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setError('Please enter a valid account email.');
      return;
    }
    if (!resetCode.trim()) {
      setError('Please enter your reset code.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/confirm-reset', {
        method: 'POST',
        body: JSON.stringify({ email: clean, resetCode: resetCode.trim(), newPassword }),
      });
      setResetMessage(res.message);
      setResetMode(false);
      setEmail(clean);
      setPassword('');
      setResetCode('');
      setNewPassword('');
      setPreviewResetCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  }

  const displayedError = error || demoError || sessionNotice;

  return (
    <div className="min-h-screen bg-[#FAF9FC] flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md flex flex-col gap-5">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#44474E] hover:text-[#0F294A] self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Career Guide</span>
        </button>

        <div className="bg-white border border-[#C4C6CF] rounded-xl p-7 flex flex-col gap-5">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-[#0369A1]" aria-hidden="true" />
            <span className="font-headline text-lg font-bold text-[#0F294A]">Career Guide</span>
          </div>

          {!resetMode ? (
            <>
              <div>
                <h1 className="text-2xl font-bold text-[#1B1B1E]">
                  {mode === 'signup' ? 'Create your student account' : 'Welcome back'}
                </h1>
                <p className="mt-1 text-sm text-[#44474E]">
                  {mode === 'signup'
                    ? 'Save your profile, career roadmap, and progress across sessions.'
                    : 'Sign in to continue your career roadmap and mentor sessions.'}
                </p>
              </div>

              {displayedError && (
                <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
                  {displayedError}
                </div>
              )}

              {resetMessage && (
                <div className="p-3 rounded-lg bg-[#D1FAE5] text-[#064E3B] text-sm">
                  {resetMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                {mode === 'signup' && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="fullName" className="text-sm font-medium text-[#1B1B1E]">
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="email" className="text-sm font-medium text-[#1B1B1E]">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.edu"
                    className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="text-sm font-medium text-[#1B1B1E]">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          if (!resetEmail && email.trim()) setResetEmail(email.trim());
                          setError('');
                        }}
                        className="text-xs text-[#0369A1] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#C4C6CF] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#565F6E] hover:text-[#1B1B1E] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0F294A] hover:bg-[#1E3A63] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading
                    ? 'Please wait...'
                    : mode === 'signup'
                      ? 'Create Account & Start Onboarding'
                      : 'Sign In'}
                </button>
              </form>

              <div className="pt-3 border-t border-[#E0E2EB] flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onDemoSignIn}
                  disabled={demoLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#E0F2FE] text-[#0C4A6E] hover:bg-[#bae6fd] text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {demoLoading ? 'Signing in...' : 'Try Demo Student (Aarav Kulkarni · B.Tech Sem 3)'}
                </button>

                <p className="text-center text-xs text-[#565F6E] font-mono">
                  Demo credentials: aarav.kulkarni@demo.edu / DemoStudent123!
                </p>

                <p className="text-center text-sm text-[#44474E]">
                  {mode === 'signup' ? (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className="text-[#0369A1] font-medium hover:underline cursor-pointer"
                      >
                        Sign in
                      </button>
                    </>
                  ) : (
                    <>
                      New to Career Guide?{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('signup')}
                        className="text-[#0369A1] font-medium hover:underline cursor-pointer"
                      >
                        Create account
                      </button>
                    </>
                  )}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <h1 className="text-xl font-bold text-[#1B1B1E]">Reset your password</h1>
                <p className="mt-1 text-sm text-[#44474E]">
                  Request a one-time reset code and choose a new password.
                </p>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
                  {error}
                </div>
              )}
              {resetMessage && (
                <div className="p-3 rounded-lg bg-[#D1FAE5] text-[#064E3B] text-sm">
                  <p>{resetMessage}</p>
                  {previewResetCode && (
                    <p className="mt-1 font-mono text-xs">Reset code: {previewResetCode}</p>
                  )}
                </div>
              )}

              <form onSubmit={handleRequestReset} noValidate className="flex flex-col gap-3">
                <label htmlFor="reset-email" className="text-xs font-medium text-[#1B1B1E]">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2 px-4 rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Sending...' : 'Request Reset Code'}
                </button>
              </form>

              <form onSubmit={handleConfirmReset} noValidate className="flex flex-col gap-3 pt-3 border-t border-[#E0E2EB]">
                <label htmlFor="reset-code" className="text-xs font-medium text-[#1B1B1E]">
                  Reset Code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter reset code"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm font-mono"
                />
                <label htmlFor="reset-new-password" className="text-xs font-medium text-[#1B1B1E]">
                  New Password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (8+ characters)"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2 px-4 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Updating...' : 'Confirm New Password'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setError('');
                }}
                className="text-sm text-[#0369A1] hover:underline self-start cursor-pointer"
              >
                Back to sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
