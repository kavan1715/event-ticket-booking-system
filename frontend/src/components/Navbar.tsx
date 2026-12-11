import {
  CalendarDays,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'border-[#C8A96B] text-[#111111] dark:text-[#C8A96B]'
        : 'border-transparent text-[#555555] hover:text-[#111111] dark:text-[#A8A59E] dark:hover:text-[#F7F6F2]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E0DB] bg-[#F7F6F2]/85 backdrop-blur-md transition-colors duration-200 dark:border-[#2E2E2E] dark:bg-[#111111]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? '/events' : '/login'}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#111111] dark:text-[#F7F6F2]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#111111] text-[#C8A96B] shadow-xs dark:bg-[#1A1A1A]">
            <Ticket className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-xl tracking-tight">EventHub</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
          {isAuthenticated ? (
            <>
              <NavLink to="/events" className={navLinkClass}>
                <CalendarDays className="h-4 w-4 text-[#C8A96B]" />
                <span>Upcoming Events</span>
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="h-4 w-4 text-[#C8A96B]" />
                <span>My Bookings</span>
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4 text-[#C8A96B]" />
                  <span>Admin Panel</span>
                </NavLink>
              )}
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                <span>Login</span>
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                <span>Register</span>
              </NavLink>
            </>
          )}
        </nav>

        {/* Right controls: Theme Toggle, User Badge, Logout */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E0DB] bg-white text-[#555555] transition-all hover:border-[#C8A96B] hover:text-[#C8A96B] hover:shadow-[0_0_12px_rgba(200,169,107,0.25)] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#F7F6F2] dark:hover:border-[#C8A96B] dark:hover:text-[#C8A96B]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated && user && (
            <>
              <div className="flex items-center gap-2 rounded-full border border-[#E2E0DB] bg-white px-3 py-1.5 text-sm dark:border-[#2E2E2E] dark:bg-[#1A1A1A]">
                <UserCheck className="h-4 w-4 text-[#C8A96B]" />
                <span className="font-medium text-[#111111] dark:text-[#F7F6F2]">
                  {user.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
                    isAdmin
                      ? 'bg-[#C8A96B]/20 text-[#8A6D35] dark:bg-[#C8A96B]/20 dark:text-[#C8A96B]'
                      : 'bg-[#F3ECE0] text-[#555555] dark:bg-[#252525] dark:text-[#D1CEC7]'
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E0DB] bg-white px-3.5 py-2 text-sm font-medium text-[#111111] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#F7F6F2] dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E0DB] bg-white text-[#555555] dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-[#F7F6F2]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-xl p-2 text-[#555555] hover:bg-[#F3ECE0] dark:text-[#F7F6F2] dark:hover:bg-[#252525]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E2E0DB] bg-white px-4 py-3 dark:border-[#2E2E2E] dark:bg-[#1A1A1A] md:hidden">
          <div className="flex flex-col gap-1">
            {isAuthenticated && user ? (
              <>
                <div className="mb-2 flex items-center justify-between rounded-xl bg-[#FAF7F0] px-3 py-2 text-sm dark:bg-[#252525]">
                  <span className="font-medium text-[#111111] dark:text-[#F7F6F2]">
                    {user.name}
                  </span>
                  <span className="rounded-full bg-[#F3ECE0] px-2 py-0.5 text-xs font-semibold text-[#111111] dark:bg-[#1A1A1A] dark:text-[#C8A96B]">
                    {user.role}
                  </span>
                </div>
                <NavLink
                  to="/events"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <CalendarDays className="h-4 w-4 text-[#C8A96B]" />
                  <span>Upcoming Events</span>
                </NavLink>
                <NavLink
                  to="/bookings"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Ticket className="h-4 w-4 text-[#C8A96B]" />
                  <span>My Bookings</span>
                </NavLink>
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <ShieldCheck className="h-4 w-4 text-[#C8A96B]" />
                    <span>Admin Panel</span>
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className={navLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Register
                </NavLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
