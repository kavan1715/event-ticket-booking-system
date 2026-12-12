import axios from 'axios';
import type {
  ApiError,
  ApiSuccess,
  AuthData,
  LoginPayload,
  RegisterPayload,
} from '../types';

export const TOKEN_STORAGE_KEY = 'eventhub_token';
export const USER_STORAGE_KEY = 'eventhub_user';
export const AUTH_EXPIRED_EVENT = 'eventhub:auth-expired';

/**
 * Ensures the API base URL always targets the backend's `/api` mount path,
 * whether VITE_API_BASE_URL is a bare origin, already ends with `/api`, or is unset.
 */
export function normalizeApiBaseUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return '/api';
  }

  const withoutTrailingSlash = trimmed.replace(/\/+$/, '');
  if (withoutTrailingSlash.endsWith('/api')) {
    return withoutTrailingSlash;
  }

  return `${withoutTrailingSlash}/api`;
}

export const apiClient = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthEndpoint) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        }
      }
    }

    return Promise.reject(error);
  },
);

/**
 * Extracts a clean, user-facing error message from an Axios or unknown error.
 */
export function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error)) {
    const serverMessage = error.response?.data?.message;
    if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
      return serverMessage;
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthData> {
    const response = await apiClient.post<ApiSuccess<AuthData>>('/auth/login', payload);
    return response.data.data;
  },

  async register(payload: RegisterPayload): Promise<AuthData> {
    const response = await apiClient.post<ApiSuccess<AuthData>>('/auth/register', payload);
    return response.data.data;
  },
};
