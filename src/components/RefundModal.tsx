import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Flex, Input, InputNumber, Modal, Segmented, Spin, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '../api/endpoints';
import type { Refundable, Tender } from '../types';
import { apiMessage } from '../utils/apiError';
import { formatMoney, tengeToTiyns } from '../utils/money';

const { Text } = Typography;

interface Props {
  orderId: string | null;
  title: string;
  onClose: () => void;
}

/** What the next portions of a line bring back, counted the way the server does. */
function shareOf(item: Refundable['items'][number], portions: number): number {
  const upTo = (n: number) =>
    n >= item.quantity
      ? item.paidTiyns
      : Math.min(item.paidTiyns, tengeToTiyns(Math.round((item.paidTiyns * n) / item.quantity / 100)));
  return upTo(item.refundedQuantity + portions) - upTo(item.refundedQuantity);
}

/** Give money back for the whole bill or for single dishes. */
export function RefundModal({ orderId, title, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [whole, setWhole] = useState(true);
  const [portions, setPortions] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState<Tender>();

  const { data, isLoading } = useQuery({
    queryKey: ['refundable', orderId],
    queryFn: () => paymentsApi.refundable(orderId!),
    enabled: Boolean(orderId),
    staleTime: 0,
  });

  useEffect(() => {
    if (!orderId) return;
    setWhole(true);
    setPortions({});
    setReason('');
    setMethod(undefined);
  }, [orderId]);

  const left = data ? data.totalTiyns - data.refundedTiyns : 0;
  const picked = (data?.items ?? []).filter((i) => portions[i.itemId] > 0);
  const amount = whole
    ? left
    : Math.min(left, picked.reduce((sum, i) => sum + shareOf(i, portions[i.itemId]), 0));
  const tenders = (data?.methods ?? []).filter((m) => m.amountTiyns > 0);
  const askMethod = !whole && tenders.length > 1 && amount < left;
  const fits = tenders.filter((m) => m.amountTiyns >= amount);
  // Something is always chosen on screen, so the same thing is chosen here.
  const back = (fits.find((m) => m.method === method) ?? fits[0])?.method;

  const refund = useMutation({
    mutationFn: () =>
      paymentsApi.refund(orderId!, {
        reason: reason.trim(),
        ...(whole
          ? {}
          : {
              items: picked.map((i) => ({ itemId: i.itemId, quantity: portions[i.itemId] })),
              method: askMethod ? back : undefined,
            }),
      }),
    onSuccess: () => {
      message.success(t('refund.done', { amount: formatMoney(amount) }), 6);
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 8),
    onSettled: () =>
      Promise.all(
        ['refundable', 'receipts', 'dashboard', 'shift', 'reports', 'fiscal'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });

  const ready = amount > 0 && reason.trim().length >= 3 && (!askMethod || Boolean(back));

  return (
    <Modal
      open={Boolean(orderId)}
      title={`${t('refund.title')} · ${title}`}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      {isLoading || !data ? (
        <Spin />
      ) : left <= 0 ? (
        <Alert type="info" showIcon title={t('refund.nothingLeft')} />
      ) : (
        <Flex vertical gap={14}>
          <Segmented
            block
            size="large"
            value={whole ? 'whole' : 'items'}
            onChange={(v) => setWhole(v === 'whole')}
            options={[
              { value: 'whole', label: t('refund.whole') },
              { value: 'items', label: t('refund.byDish') },
            ]}
          />
          {!whole &&
            data.items.map((item) => {
              const available = item.quantity - item.refundedQuantity;
              return (
                <Flex key={item.itemId} justify="space-between" align="center" gap={12}>
                  <div style={{ minWidth: 0 }}>
                    <Text disabled={!available}>{item.name}</Text>
                    <br />
                    <Text type="secondary">
                      {t('refund.available', { count: available })} ·{' '}
                      {formatMoney(shareOf(item, 1))}
                    </Text>
                  </div>
                  <InputNumber
                    min={0}
                    max={available}
                    disabled={!available}
                    value={portions[item.itemId] ?? 0}
                    onChange={(v) =>
                      setPortions((now) => ({ ...now, [item.itemId]: Number(v) || 0 }))
                    }
                    size="large"
                    style={{ width: 96 }}
                    aria-label={item.name}
                  />
                </Flex>
              );
            })}
          {askMethod && !back && <Alert type="warning" showIcon title={t('refund.inTwo')} />}
          {askMethod && back && (
            <Segmented<Tender>
              block
              size="large"
              value={back}
              onChange={setMethod}
              options={tenders.map((m) => ({
                value: m.method,
                disabled: m.amountTiyns < amount,
                label: `${t(`payment.${m.method}`)} (${formatMoney(m.amountTiyns)})`,
              }))}
            />
          )}
          <Input.TextArea
            placeholder={t('refund.reason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={300}
            rows={2}
          />
          <Text type="secondary">{t('refund.hint')}</Text>
          <Button
            type="primary"
            danger
            size="large"
            block
            disabled={!ready}
            loading={refund.isPending}
            onClick={() => refund.mutate()}
          >
            {t('refund.submit')} · {formatMoney(amount)}
          </Button>
        </Flex>
      )}
    </Modal>
  );
}
