import { useState, type FormEvent } from 'react';
import { Compass, ArrowLeft } from 'lucide-react';
import type { PageId, User } from '../types';
import { apiRequest, setAuthToken } from '../lib/api';

interface AuthPagesProps {
  mode: 'login' | 'signup';
  onNavigate: (page: PageId) => void;
  onAuthSuccess: (user: User, isNewRegistration?: boolean) => void;
  onDemoSignIn: () => void;
  demoLoading: boolean;
}

export function AuthPages({
  mode,
  onNavigate,
  onAuthSuccess,
  onDemoSignIn,
  demoLoading,
}: AuthPagesProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password reset state
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password }),
        });
        setAuthToken(res.token);
        onAuthSuccess(res.user, true);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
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
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; previewResetCode?: string }>('/api/auth/request-reset', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      setResetMessage(res.message);
      if (res.previewResetCode) setPreviewResetCode(res.previewResetCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request reset.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmReset(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/confirm-reset', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail, resetCode, newPassword }),
      });
      setResetMessage(res.message);
      setResetMode(false);
      setEmail(resetEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  }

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

              {error && (
                <div role="alert" className="p-3 rounded-lg bg-[#FFDAD6] text-[#93000A] text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {mode === 'signup' && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="fullName" className="text-sm font-medium text-[#1B1B1E]">
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      minLength={2}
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
                    required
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
                          setError('');
                        }}
                        className="text-xs text-[#0369A1] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="px-3.5 py-2.5 rounded-lg border border-[#C4C6CF] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
                  />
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

              <form onSubmit={handleRequestReset} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2 px-4 rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
                >
                  Generate Reset Code
                </button>
              </form>

              <form onSubmit={handleConfirmReset} className="flex flex-col gap-3 pt-3 border-t border-[#E0E2EB]">
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Enter reset code"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm font-mono"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (8+ characters)"
                  className="px-3.5 py-2 rounded-lg border border-[#C4C6CF] text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="py-2 px-4 rounded-lg bg-[#0F294A] text-white text-sm font-medium cursor-pointer"
                >
                  Confirm New Password
                </button>
              </form>

              <button
                type="button"
                onClick={() => setResetMode(false)}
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
