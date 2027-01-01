import { useEffect, useRef } from 'react';
import { Button, Flex, notification } from 'antd';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { goTo } from '../utils/navigation';
import { orderPath } from '../utils/paths';
import { connectSocket, disconnectSocket } from '../websocket/socket';
import { ring } from './sound';

/** What each kind of event makes out of date. */
const STALE: Array<[RegExp, string[]]> = [
  [/^(ORDER|TABLE|KITCHEN|DISHES)_/, ['orders', 'order', 'tables', 'kitchen', 'dashboard']],
  [
    /^(PAYMENT_|ORDER_PAID|ORDER_REFUNDED|ORDER_PREPAID)/,
    ['shift', 'dashboard', 'reports', 'fiscal', 'refundable', 'receipts'],
  ],
  [/^SHIFT_/, ['shift', 'shifts', 'orders', 'dashboard', 'reports']],
  [/^FISCAL_/, ['shift', 'fiscal', 'receipts']],
  [/^MENU_/, ['products', 'categories', 'menu', 'modifier-groups', 'modifiers']],
  [/^PRINTER_/, ['printer']],
];

/** Events come in bursts: one tap in the kitchen raises three or four. */
const SETTLE_MS = 200;

function useFreshData(queryClient: QueryClient): (event: string) => void {
  const stale = useRef(new Set<string>());
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (event) => {
    for (const [pattern, keys] of STALE) {
      if (pattern.test(event)) keys.forEach((key) => stale.current.add(key));
    }
    timer.current ??= window.setTimeout(() => {
      timer.current = undefined;
      const keys = [...stale.current];
      stale.current.clear();
      keys.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    }, SETTLE_MS);
  };
}

interface DishesReady {
  kitchenOrderId: string;
  orderId: string;
  tableName?: string;
  waiterId: string;
  items: string[];
}

const FALLBACK_MS = 10_000;

/**
 * One live connection for the whole app: screens refresh by themselves, and a
 * waiter hears about ready dishes whatever page they are on.
 */
export function LiveUpdates() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const markStale = useFreshData(queryClient);
  const [notify, holder] = notification.useNotification({ placement: 'top', top: 72 });

  // Handlers change with the language; the connection should not.
  const handlers = useRef({ markStale, ready: (() => {}) as (dish: DishesReady) => void });
  handlers.current = {
    markStale,
    ready: (dish) => {
      const user = useAuthStore.getState().user;
      if (!user || dish.waiterId !== user.id) return;
      ring('ready');
      const key = dish.kitchenOrderId;
      const close = () => notify.destroy(key);
      notify.success({
        key,
        duration: 0,
        title: t('waiter.dishesReady', { table: dish.tableName ?? '' }),
        description: dish.items.join(', '),
        actions: (
          <Flex gap={8}>
            <Button
              onClick={() => {
                close();
                goTo(orderPath(dish.orderId, user));
              }}
            >
              {t('waiter.openOrder')}
            </Button>
            <Button
              type="primary"
              onClick={() => {
                close();
                void ordersApi
                  .markServed(dish.orderId)
                  .catch(() => undefined)
                  .then(() => queryClient.invalidateQueries({ queryKey: ['order'] }));
              }}
            >
              {t('waiter.served')}
            </Button>
          </Flex>
        ),
      });
    },
  };

  useEffect(() => {
    if (!userId) return;
    const socket = connectSocket();
    let seenBefore = false;
    const onReady = () => {
      // Whatever happened while the connection was down was not announced. And
      // a page opened without a connection stands on an error until asked again.
      const everything = seenBefore;
      void queryClient.invalidateQueries({
        predicate: ({ state }) => everything || state.status === 'error',
      });
      seenBefore = true;
    };
    const onAny = (event: string, payload: unknown) => {
      handlers.current.markStale(event);
      if (event === 'DISHES_READY') handlers.current.ready(payload as DishesReady);
    };
    socket.on('SESSION_READY', onReady);
    socket.onAny(onAny);
    // Without the live connection the screens still keep up, only slower.
    const fallback = window.setInterval(() => {
      if (!socket.connected) void queryClient.invalidateQueries({ type: 'active' });
    }, FALLBACK_MS);
    return () => {
      window.clearInterval(fallback);
      socket.off('SESSION_READY', onReady);
      socket.offAny(onAny);
      disconnectSocket();
    };
  }, [userId, queryClient]);

  return holder;
}
