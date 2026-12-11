import { AlertCircle, Eye, EyeOff, Loader2, LogIn, Shield, Sparkles, Ticket, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiErrorMessage } from '../services/api';

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = (location.state as LocationState | null)?.from?.pathname || '/events';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fillDemoUser = () => {
    setEmail('user@eventhub.com');
    setPassword('User@12345');
    setErrorMessage(null);
  };

  const fillDemoAdmin = () => {
    setEmail('admin@eventhub.com');
    setPassword('Admin@12345');
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-[#E2E0DB] bg-white shadow-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A] lg:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#111111] p-10 text-[#F7F6F2] lg:col-span-5 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#C8A96B]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#C8A96B]/10 blur-3xl"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#1A1A1A] px-3 py-1 text-xs font-semibold tracking-wider text-[#C8A96B] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Premier Box Office</span>
            </span>
            <h2 className="font-display mt-6 text-4xl leading-tight font-bold tracking-tight">
              Curated live events, booked seamlessly.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A8A59E]">
              Reserve front-row seats for concerts, tech summits, championship fixtures, and
              intimate theatre productions with atomic seat inventory protection.
            </p>
          </div>

          <div className="relative space-y-3 border-t border-[#2E2E2E] pt-6 text-xs text-[#A8A59E]">
            <div className="flex items-center gap-2.5">
              <Ticket className="h-4 w-4 text-[#C8A96B]" />
              <span>Instant digital confirmation &amp; pre-event cancellation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-[#C8A96B]" />
              <span>Transparent INR pricing with zero hidden fees</span>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-md">
            <div className="mb-6">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
                Sign in to discover upcoming events and manage your tickets.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 pr-10 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#858585] hover:text-[#C8A96B]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2] shadow-sm transition-colors hover:bg-[#C8A96B] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>

            {/* Quick-fill demo credentials */}
            <div className="mt-6 border-t border-[#E2E0DB] pt-5 dark:border-[#2E2E2E]">
              <p className="mb-2.5 text-center text-[11px] font-semibold tracking-wider text-[#858585] uppercase">
                Quick Fill Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={fillDemoUser}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#C8A96B] hover:bg-[#F3ECE0] dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:hover:border-[#C8A96B]"
                >
                  <User className="h-3.5 w-3.5 text-[#C8A96B]" />
                  <span>Demo User</span>
                </button>
                <button
                  type="button"
                  onClick={fillDemoAdmin}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C8A96B]/40 bg-[#F3ECE0] px-3 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#C8A96B] hover:bg-[#C8A96B]/25 dark:border-[#C8A96B]/40 dark:bg-[#252525] dark:text-[#C8A96B]"
                >
                  <Shield className="h-3.5 w-3.5 text-[#C8A96B]" />
                  <span>Demo Admin</span>
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-[#555555] dark:text-[#A8A59E]">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#111111] underline decoration-[#C8A96B] decoration-2 underline-offset-4 hover:text-[#B89758] dark:text-[#C8A96B]"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
