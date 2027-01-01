import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { useAuthStore } from '../stores/authStore';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

/** Long enough for a fiscal receipt, short enough to notice a dead Wi-Fi. */
const TIMEOUT_MS = 30_000;

export const api = axios.create({
  baseURL,
  timeout: TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

let refreshing: Promise<string | null> | null = null;

/**
 * Exchange the refresh token for a new pair.
 *
 * Answers null only when the server says the session is over. With no
 * connection it throws and the session stays: a waiter who walked out of Wi-Fi
 * range must not have to sign in again in the middle of an order.
 */
async function exchangeTokens(staleAccessToken?: string): Promise<string | null> {
  // Another tab may have refreshed while this one was asleep.
  await useAuthStore.persist.rehydrate();
  const { accessToken, refreshToken, setTokens, endSession } = useAuthStore.getState();
  if (accessToken && staleAccessToken && accessToken !== staleAccessToken) return accessToken;
  if (!refreshToken) {
    endSession();
    return null;
  }
  try {
    const { data } = await axios.post<{ accessToken: string; refreshToken?: string }>(
      `${baseURL}/auth/refresh`,
      { refreshToken },
      { timeout: TIMEOUT_MS },
    );
    setTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || refreshToken,
    });
    return data.accessToken;
  } catch (error) {
    const status = (error as AxiosError).response?.status;
    if (status === 401 || status === 403) {
      endSession();
      return null;
    }
    throw error;
  }
}

/** One exchange at a time, however many requests ran into an expired token. */
export function refreshAccessToken(staleAccessToken?: string): Promise<string | null> {
  refreshing ??= exchangeTokens(staleAccessToken).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;

    const sent = String(original.headers.Authorization || '').replace('Bearer ', '');
    const newToken = await refreshAccessToken(sent);
    if (!newToken) return Promise.reject(error);
    original.headers.Authorization = `Bearer ${newToken}`;
    return api(original);
  },
);
