import { QueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { useAuthStore } from '../stores/authStore';

/** A refusal will not change its mind; a dropped connection may come back. */
function worthRetrying(failures: number, error: unknown): boolean {
  const status = (error as AxiosError | undefined)?.response?.status;
  if (status && status < 500) return false;
  return failures < 2;
}

/**
 * `networkMode: 'always'`: the server is in the next room, so "no internet" in
 * the browser means nothing. And a payment pressed without a connection must
 * fail at once — by default it would wait and go through minutes later.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: worthRetrying,
      refetchOnWindowFocus: true,
      staleTime: 10_000,
      networkMode: 'always',
    },
    mutations: { retry: false, networkMode: 'always' },
  },
});

// Nothing of the previous person may stay on the screen of the next one.
useAuthStore.subscribe((now, before) => {
  if (now.user?.id !== before.user?.id) queryClient.clear();
});
