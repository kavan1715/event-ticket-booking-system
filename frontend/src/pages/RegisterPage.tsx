import { AlertCircle, Loader2, Shield, Sparkles, Ticket, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiErrorMessage } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Name must be at least 2 characters long.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      navigate('/events', { replace: true });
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
              <span>Join EventHub</span>
            </span>
            <h2 className="font-display mt-6 text-4xl leading-tight font-bold tracking-tight">
              Your front-row pass to unforgettable moments.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A8A59E]">
              Create an account in seconds to unlock upcoming shows, track reservations, and
              manage cancellations effortlessly.
            </p>
          </div>

          <div className="relative space-y-3 border-t border-[#2E2E2E] pt-6 text-xs text-[#A8A59E]">
            <div className="flex items-center gap-2.5">
              <Ticket className="h-4 w-4 text-[#C8A96B]" />
              <span>Live seat availability with real-time total calculation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 text-[#C8A96B]" />
              <span>Protected accounts with encrypted password storage</span>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-md">
            <div className="mb-6">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm text-[#555555] dark:text-[#A8A59E]">
                Join EventHub to book concerts, conferences, sports, and theatre tickets.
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
                  htmlFor="register-name"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alice Johnson"
                  className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                />
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Email address
                </label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@example.com"
                  className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                />
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Password
                </label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                />
              </div>

              <div>
                <label
                  htmlFor="register-confirm-password"
                  className="mb-1.5 block text-xs font-semibold tracking-wide text-[#555555] uppercase dark:text-[#A8A59E]"
                >
                  Confirm password
                </label>
                <input
                  id="register-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-[#E2E0DB] bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#858585] focus:border-[#C8A96B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8A96B]/25 dark:border-[#2E2E2E] dark:bg-[#252525] dark:text-[#F7F6F2] dark:placeholder:text-[#858585] dark:focus:bg-[#252525]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111111] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2] shadow-sm transition-colors hover:bg-[#C8A96B] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C8A96B] dark:text-[#111111] dark:hover:bg-[#B89758]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#555555] dark:text-[#A8A59E]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#111111] underline decoration-[#C8A96B] decoration-2 underline-offset-4 hover:text-[#B89758] dark:text-[#C8A96B]"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
