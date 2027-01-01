import { useEffect } from 'react';
import { useRestaurant } from '../hooks/useRestaurant';
import { setDisplayTimezone } from '../utils/time';

/**
 * Keeps displayed timestamps in the restaurant's timezone.
 *
 * Reports group by the restaurant's local day; without this a tablet left on a
 * different zone would print a check at 23:50 and file it under the next day.
 */
export function RestaurantTimezoneSync() {
  const timezone = useRestaurant()?.timezone;
  useEffect(() => {
    if (timezone) setDisplayTimezone(timezone);
  }, [timezone]);
  return null;
}
