import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import {
  apiClient,
  authApi,
  normalizeApiBaseUrl,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../services/api';
import { THEME_STORAGE_KEY } from '../context/ThemeContext';
import { eventsService } from '../services/events.service';

function renderWithRouter(initialEntries: string[] = ['/login']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Frontend Authentication & Role-Based Navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('LoginPage', () => {
    it('validates email and password client-side before calling API', async () => {
      const user = userEvent.setup();
      const loginSpy = vi.spyOn(authApi, 'login');
      renderWithRouter(['/login']);

      await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByRole('alert')).toHaveTextContent(/valid email address/i);
      expect(loginSpy).not.toHaveBeenCalled();

      await user.clear(screen.getByLabelText(/email address/i));
      await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByRole('alert')).toHaveTextContent(/enter your password/i);
      expect(loginSpy).not.toHaveBeenCalled();
    });

    it('supports quick-fill demo buttons and submits valid credentials to navigate to /events', async () => {
      const user = userEvent.setup();
      const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValue({
        token: 'jwt-user-token',
        user: {
          id: 'u1',
          name: 'Sample User',
          email: 'user@eventhub.com',
          role: 'USER',
        },
      });

      renderWithRouter(['/login']);

      await user.click(screen.getByRole('button', { name: /demo user/i }));
      expect(screen.getByLabelText(/email address/i)).toHaveValue('user@eventhub.com');
      expect(screen.getByLabelText(/^password$/i)).toHaveValue('User@12345');

      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(loginSpy).toHaveBeenCalledWith({
          email: 'user@eventhub.com',
          password: 'User@12345',
        });
      });

      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-user-token');
    });

    it('renders normalized API error message when login fails', async () => {
      const user = userEvent.setup();
      vi.spyOn(authApi, 'login').mockRejectedValue(new Error('Invalid email or password'));

      renderWithRouter(['/login']);

      await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
      await user.type(screen.getByLabelText(/^password$/i), 'WrongPassword123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    });
  });

  describe('RegisterPage', () => {
    it('validates password match and registers a new user cleanly', async () => {
      const user = userEvent.setup();
      const registerSpy = vi.spyOn(authApi, 'register').mockResolvedValue({
        token: 'jwt-new-user',
        user: {
          id: 'u2',
          name: 'Alice Johnson',
          email: 'alice@example.com',
          role: 'USER',
        },
      });

      renderWithRouter(['/register']);

      await user.type(screen.getByLabelText(/full name/i), 'Alice Johnson');
      await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
      await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
      await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(screen.getByRole('alert')).toHaveTextContent(/passwords do not match/i);
      expect(registerSpy).not.toHaveBeenCalled();

      await user.clear(screen.getByLabelText(/confirm password/i));
      await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(registerSpy).toHaveBeenCalledWith({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'StrongPass123!',
        });
      });

      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    });
  });

  describe('Navbar & Role-Based Route Protection', () => {
    it('hides Admin Panel and USER role label for regular USER accounts', async () => {
      const user = userEvent.setup();
      localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify({ id: 'u1', name: 'Regular User', email: 'u@test.com', role: 'USER' }),
      );

      renderWithRouter(['/admin']);

      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /upcoming events/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /admin panel/i })).not.toBeInTheDocument();
      expect(screen.getByText('Regular User')).toBeInTheDocument();
      expect(screen.queryByText('USER')).not.toBeInTheDocument();

      // Also verify mobile drawer shows only name without USER badge
      await user.click(screen.getByRole('button', { name: /toggle navigation menu/i }));
      expect(screen.getAllByText('Regular User')).toHaveLength(2);
      expect(screen.queryByText('USER')).not.toBeInTheDocument();
    });

    it('shows Admin Panel and ADMIN badge for ADMIN role, allows /admin route, and logs out cleanly', async () => {
      const user = userEvent.setup();
      localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt');
      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify({ id: 'a1', name: 'EventHub Admin', email: 'a@test.com', role: 'ADMIN' }),
      );

      renderWithRouter(['/admin']);

      expect(await screen.findByRole('heading', { name: /admin panel/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /admin panel/i })).toBeInTheDocument();
      expect(screen.getByText('EventHub Admin')).toBeInTheDocument();
      expect(screen.getByText('ADMIN')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /logout/i }));

      expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
    });

    it('toggles Light/Dark theme class on html and persists preference', async () => {
      const user = userEvent.setup();
      renderWithRouter(['/login']);

      expect(document.documentElement.classList.contains('dark')).toBe(false);

      const toggleButtons = screen.getAllByRole('button', { name: /toggle theme/i });
      await user.click(toggleButtons[0]);

      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

      await user.click(toggleButtons[0]);

      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    });
  });

  describe('API Client Interceptors & 401 Session Handling', () => {
    it('attaches Bearer token from localStorage and clears session on protected 401 response', async () => {
      localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-jwt');
      localStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify({ id: 'u1', name: 'Regular User', email: 'u@test.com', role: 'USER' }),
      );

      renderWithRouter(['/events']);
      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();

      // Verify request interceptor injects Authorization header
      const adapterSpy = vi.fn().mockRejectedValue(
        new AxiosError(
          'Unauthorized',
          'ERR_BAD_REQUEST',
          { url: '/events', headers: new AxiosHeaders() },
          null,
          {
            status: 401,
            statusText: 'Unauthorized',
            headers: {},
            config: { url: '/events', headers: new AxiosHeaders() },
            data: { status: 'error', message: 'Invalid or expired authentication token' },
          },
        ),
      );

      const originalAdapter = apiClient.defaults.adapter;
      apiClient.defaults.adapter = adapterSpy;

      try {
        await act(async () => {
          await expect(apiClient.get('/events')).rejects.toThrow();
        });
      } finally {
        apiClient.defaults.adapter = originalAdapter;
      }

      const requestConfig = adapterSpy.mock.calls[0][0] as { headers: AxiosHeaders };
      expect(requestConfig.headers.Authorization).toBe('Bearer expired-jwt');
      expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
      expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
    });

    it('normalizes VITE_API_BASE_URL so requests always target /api without duplicating /api/api', () => {
      expect(normalizeApiBaseUrl(undefined)).toBe('/api');
      expect(normalizeApiBaseUrl('')).toBe('/api');
      expect(normalizeApiBaseUrl('/api')).toBe('/api');
      expect(normalizeApiBaseUrl('/api/')).toBe('/api');
      expect(normalizeApiBaseUrl('https://event-ticket-booking-system.onrender.com')).toBe(
        'https://event-ticket-booking-system.onrender.com/api',
      );
      expect(normalizeApiBaseUrl('https://event-ticket-booking-system.onrender.com/')).toBe(
        'https://event-ticket-booking-system.onrender.com/api',
      );
      expect(normalizeApiBaseUrl('https://event-ticket-booking-system.onrender.com/api')).toBe(
        'https://event-ticket-booking-system.onrender.com/api',
      );
      expect(normalizeApiBaseUrl('https://event-ticket-booking-system.onrender.com/api/')).toBe(
        'https://event-ticket-booking-system.onrender.com/api',
      );
    });
  });
});
