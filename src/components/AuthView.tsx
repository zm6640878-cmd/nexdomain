import { useState } from 'react';
import { Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { DEMO_CREDENTIALS } from '../services/storage';

interface AuthViewProps {
  allowNewSignups: boolean;
  onLogin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onSignup: (payload: {
    name: string;
    email: string;
    password: string;
    githubUsername: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

function getPasswordStrength(password: string): { label: string; score: number } {
  if (!password) return { label: '', score: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', score };
  if (score === 2) return { label: 'Fair', score };
  if (score === 3) return { label: 'Good', score };
  return { label: 'Strong', score };
}

export function AuthView({ allowNewSignups, onLogin, onSignup }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Enter your password.');
        return;
      }
      setSubmitting(true);
      const res = await onLogin(normalizedEmail, password);
      setSubmitting(false);
      if (!res.ok) setError(res.error ?? 'Could not sign in.');
      return;
    }

    if (!allowNewSignups) {
      setError('New local registrations are currently paused by the workspace administrator.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }

    setSubmitting(true);
    const res = await onSignup({
      name: name.trim(),
      email: normalizedEmail,
      password,
      githubUsername: githubUsername.trim().replace(/^@/, ''),
    });
    setSubmitting(false);
    if (!res.ok) setError(res.error ?? 'Could not create account.');
  };

  const handleDemoAccess = async (kind: 'user' | 'admin') => {
    setError(null);
    setMode('login');
    const demoEmail = kind === 'admin' ? DEMO_CREDENTIALS.adminEmail : DEMO_CREDENTIALS.userEmail;
    const demoPassword =
      kind === 'admin' ? DEMO_CREDENTIALS.adminPassword : DEMO_CREDENTIALS.userPassword;
    setEmail(demoEmail);
    setPassword(demoPassword);
    setSubmitting(true);
    const res = await onLogin(demoEmail, demoPassword);
    setSubmitting(false);
    if (!res.ok) setError(res.error ?? 'Demo login failed.');
  };

  return (
    <section className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="mb-8 text-center">
        <p className="text-xs font-medium tracking-wide text-[#60A5FA]">
          NEXDOMAIN Console · Local Storage Demo
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F1F5F9]">
          {mode === 'login' ? 'Sign in to your workspace' : 'Create a free local account'}
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          No payment card or billing info required. Accounts are stored strictly inside your
          browser for this demonstration.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#1E2D4F] bg-[#0A1122] p-1">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            mode === 'login' ? 'bg-[#131E3A] text-white' : 'text-[#94A3B8] hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setError(null);
          }}
          className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            mode === 'signup' ? 'bg-[#131E3A] text-white' : 'text-[#94A3B8] hover:text-white'
          }`}
        >
          Create Account
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6"
        noValidate
      >
        {mode === 'signup' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-medium text-[#CBD5E1]">
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Amina Yusuf"
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-medium text-[#CBD5E1]">
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        {mode === 'signup' && (
          <div>
            <label htmlFor="auth-github" className="block text-xs font-medium text-[#CBD5E1]">
              GitHub Username <span className="text-[#64748B]">(optional, for PR exports)</span>
            </label>
            <input
              id="auth-github"
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="your-github-handle"
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-password" className="block text-xs font-medium text-[#CBD5E1]">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Enter password' : 'Minimum 8 characters'}
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] py-2.5 pr-11 pl-3.5 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === 'signup' && password.length > 0 && (
            <div className="mt-2 flex items-center gap-3">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((segment) => (
                  <span
                    key={segment}
                    className={`h-1 flex-1 rounded-full ${
                      segment <= strength.score
                        ? strength.score <= 1
                          ? 'bg-[#EF4444]'
                          : strength.score === 2
                            ? 'bg-[#F59E0B]'
                            : strength.score === 3
                              ? 'bg-[#3B82F6]'
                              : 'bg-[#22C55E]'
                        : 'bg-[#1E2D4F]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-[#94A3B8]">{strength.label}</span>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === 'login' ? 'Sign In' : 'Create Local Account'}
        </button>
      </form>

      {/* Demo workspace quick access */}
      <div className="mt-6 rounded-xl border border-[#1E2D4F] bg-[#0A1122] p-5">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
          <div className="text-xs leading-relaxed text-[#94A3B8]">
            <p className="font-medium text-[#CBD5E1]">Explore instantly with local demo accounts</p>
            <p className="mt-1">
              Passwords are stored as SHA-256 digests in browser <span className="font-mono">localStorage</span>.
              Use these buttons to test both member and admin dashboards.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDemoAccess('user')}
            className="rounded-lg border border-[#1E2D4F] bg-[#0E172E] px-3 py-2.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#3B82F6] hover:bg-[#131E3A] whitespace-nowrap shrink-0"
          >
            Enter User Demo
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleDemoAccess('admin')}
            className="rounded-lg border border-[#1E2D4F] bg-[#0E172E] px-3 py-2.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#3B82F6] hover:bg-[#131E3A] whitespace-nowrap shrink-0"
          >
            Enter Admin Demo
          </button>
        </div>
      </div>
    </section>
  );
}
