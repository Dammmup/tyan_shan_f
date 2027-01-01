import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { ordersApi } from '../api/endpoints';
import type { Product } from '../types';
import { apiMessage } from '../utils/apiError';
import { newRequestId } from '../utils/requestId';

/** Taps this close together make one line: three taps are «3× Лагман». */
const PAUSE_MS = 700;

interface Batch {
  product: Product;
  quantity: number;
  timer: number;
  requestId: string;
}

/**
 * One tap on a dish adds it. Taps are gathered for a moment and sent together;
 * `flush` sends what is still waiting, and must run before anything that reads
 * the bill — sending to the kitchen, printing, paying.
 */
export function useQuickAdd(orderId: string) {
  const queryClient = useQueryClient();
  const batches = useRef(new Map<string, Batch>());
  const sending = useRef(new Set<Promise<void>>());
  /** How many of each dish are on their way, to show on its button. */
  const [pending, setPending] = useState<Record<string, number>>({});

  const settle = useCallback((productId: string, quantity: number) => {
    setPending((now) => {
      const left = (now[productId] ?? 0) - quantity;
      const next = { ...now, [productId]: left };
      if (left <= 0) delete next[productId];
      return next;
    });
  }, []);

  const send = useCallback(
    (batch: Batch): Promise<void> => {
      const { product, quantity, requestId } = batch;
      window.clearTimeout(batch.timer);
      batches.current.delete(product._id);
      const request = ordersApi
        .addItem(orderId, { productId: product._id, quantity, clientRequestId: requestId })
        .then((order) => {
          queryClient.setQueryData(['order', orderId], order);
        })
        .catch((error: unknown) => {
          message.error(`${product.name}: ${apiMessage(error)}`, 6);
          void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
        })
        .finally(() => {
          settle(product._id, quantity);
          sending.current.delete(request);
        });
      sending.current.add(request);
      return request;
    },
    [orderId, queryClient, settle],
  );

  const add = useCallback(
    (product: Product) => {
      const waiting = batches.current.get(product._id);
      if (waiting) window.clearTimeout(waiting.timer);
      const batch: Batch = {
        product,
        quantity: (waiting?.quantity ?? 0) + 1,
        requestId: waiting?.requestId ?? newRequestId(),
        timer: 0,
      };
      batch.timer = window.setTimeout(() => void send(batch), PAUSE_MS);
      batches.current.set(product._id, batch);
      setPending((now) => ({ ...now, [product._id]: (now[product._id] ?? 0) + 1 }));
    },
    [send],
  );

  const flush = useCallback(async () => {
    [...batches.current.values()].forEach((batch) => void send(batch));
    await Promise.all([...sending.current]);
  }, [send]);

  // Leaving the page must not lose the last tap.
  useEffect(() => () => void flush(), [flush]);

  return { add, flush, pending };
}
