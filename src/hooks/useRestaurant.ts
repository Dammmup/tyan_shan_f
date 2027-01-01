import { useQuery } from '@tanstack/react-query';
import { restaurantsApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import type { HousePolicy, Restaurant } from '../types';
import { DEFAULT_POLICY } from '../utils/roles';

const FRESH_MS = 5 * 60 * 1000;

/** The cafe this device works for. */
export function useRestaurant(): Restaurant | undefined {
  const user = useAuthStore((s) => s.user);
  const restaurantId = useAuthStore((s) => s.restaurantId) || user?.restaurantId;
  const { data } = useQuery({
    queryKey: ['restaurants'],
    queryFn: restaurantsApi.list,
    enabled: Boolean(user),
    staleTime: FRESH_MS,
    refetchInterval: FRESH_MS,
  });
  return data?.find((r) => r._id === restaurantId) ?? data?.[0];
}

export function useHousePolicy(): HousePolicy {
  return useRestaurant()?.policy ?? DEFAULT_POLICY;
}
