import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { restaurantsApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { setDisplayTimezone } from '../utils/time';

/**
 * Keeps displayed timestamps in the restaurant's timezone.
 *
 * Reports group by the restaurant's local day; without this a tablet left on a
 * different zone would print a check at 23:50 and file it under the next day.
 */
export function RestaurantTimezoneSync() {
  const user = useAuthStore((s) => s.user);
  const restaurantId = useAuthStore((s) => s.restaurantId) || user?.restaurantId;

  const { data } = useQuery({
    queryKey: ['restaurants', 'list', 'timezone'],
    queryFn: () => restaurantsApi.list(),
    enabled: Boolean(user),
    staleTime: 60 * 60 * 1000,
  });

  useEffect(() => {
    if (!data?.length) return;
    const mine = data.find((r) => r._id === restaurantId) ?? data[0];
    setDisplayTimezone(mine?.timezone);
  }, [data, restaurantId]);

  return null;
}
