import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Flex, Modal, Segmented, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '../api/endpoints';
import type { OrderSummary, PaymentMethod, Tender } from '../types';
import { apiMessage, isConflict } from '../utils/apiError';
import { formatMoney, orderDueTiyns, tengeToTiyns, TENDERS, tiynsToTenge } from '../utils/money';
import { MoneyInput } from './MoneyInput';

const { Text } = Typography;

const BANKNOTES = [1000, 2000, 5000, 10_000, 20_000];

/** What a guest is likely to hand over: the next sums that banknotes make up. */
function likelyCash(dueTenge: number): number[] {
  const sums = BANKNOTES.map((note) => Math.ceil(dueTenge / note) * note);
  return [...new Set(sums)].filter((sum) => sum > dueTenge).slice(0, 4);
}

interface Props {
  order: OrderSummary;
  onPaid: () => void;
  /** Ask once more: on the till the button sits next to everything else. */
  confirm?: boolean;
  /** Why no money can be taken now, for example a closed shift. */
  blocked?: string;
}

/** Cash, card, mobile payment or a mix. The one place where a bill gets paid. */
export function PaymentForm({ order, onPaid, confirm, blocked }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const due = orderDueTiyns(order);
  const overpaid = Math.max(0, (order.prepaidTiyns || 0) - order.totalTiyns);

  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [received, setReceived] = useState<number | null>(null);
  const [parts, setParts] = useState<Partial<Record<Tender, number | null>>>({});

  // Another bill, or the same one with another total: start over.
  useEffect(() => {
    setReceived(tiynsToTenge(due));
    setParts({});
  }, [order._id, due]);

  const receivedTiyns = tengeToTiyns(received ?? 0);
  const short = method === 'CASH' ? Math.max(0, due - receivedTiyns) : 0;
  const change = method === 'CASH' ? Math.max(0, receivedTiyns - due) : 0;
  const splits = TENDERS.map((tender) => ({
    method: tender,
    amountTiyns: tengeToTiyns(parts[tender] ?? 0),
  })).filter((part) => part.amountTiyns > 0);
  const unsplit = due - splits.reduce((sum, part) => sum + part.amountTiyns, 0);
  const splitReady = method !== 'SPLIT' || (unsplit === 0 && splits.length > 1);
  const ready = !blocked && !overpaid && !short && splitReady;

  const pay = useMutation({
    mutationFn: () =>
      paymentsApi.create({
        orderId: order._id,
        method,
        amountTiyns: due,
        ...(method === 'CASH' ? { receivedCashTiyns: receivedTiyns } : {}),
        ...(method === 'SPLIT' ? { splits } : {}),
      }),
    onSuccess: ({ payment }) => {
      if (payment?.fiscalStatus === 'ERROR') {
        message.error(`${t('cashier.unsentReceipts')}: ${payment.fiscalError || ''}`, 8);
      } else if (payment?.fiscalStatus === 'PENDING') {
        message.success(t('payment.paidReceiptLater'), 5);
      } else {
        message.success(
          payment?.fiscalReceiptNo
            ? `${t('payment.paid')} · ${t(
                payment.fiscalStatus === 'MOCK' ? 'fiscal.status.MOCK' : 'cashier.fiscalReceipt',
              )} ${payment.fiscalReceiptNo}`
            : t('payment.paid'),
        );
      }
      onPaid();
    },
    onError: (error) => {
      message.error(apiMessage(error), isConflict(error) ? 8 : 5);
    },
    // Refused or lost on the way: in both cases see how the bill really stands.
    onSettled: () =>
      Promise.all(
        ['order', 'orders', 'tables', 'shift', 'dashboard', 'fiscal'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });

  const ask = () =>
    Modal.confirm({
      title: `${order.tableName ?? ''} · ${formatMoney(due)}`,
      content: (
        <Flex vertical gap={4}>
          {method === 'SPLIT' ? (
            splits.map((part) => (
              <Text key={part.method}>
                {t(`payment.${part.method}`)}: {formatMoney(part.amountTiyns)}
              </Text>
            ))
          ) : (
            <Text>{t(`payment.${method}`)}</Text>
          )}
          {change > 0 && (
            <Text strong>
              {t('payment.change')}: {formatMoney(change)}
            </Text>
          )}
        </Flex>
      ),
      okText: t(due > 0 ? 'payment.pay' : 'payment.closeBill'),
      cancelText: t('app.cancel'),
      onOk: () => pay.mutateAsync().catch(() => undefined),
    });

  return (
    <Flex vertical gap={14}>
      {overpaid > 0 && (
        <Alert
          type="warning"
          showIcon
          title={t('payment.depositTooBig', { amount: formatMoney(overpaid) })}
        />
      )}
      {blocked && <Alert type="warning" showIcon title={blocked} />}

      {due > 0 && (
        <Segmented<PaymentMethod>
          block
          className="pay-methods"
          size="large"
          value={method}
          onChange={setMethod}
          options={[...TENDERS, 'SPLIT' as const].map((value) => ({
            value,
            label: t(`payment.${value}`),
          }))}
        />
      )}

      {method === 'CASH' && due > 0 && (
        <Flex vertical gap={10}>
          <label>
            <Text>{t('payment.received')}</Text>
            <MoneyInput
              value={received}
              onChange={setReceived}
              status={short ? 'error' : undefined}
            />
          </label>
          <Flex gap={8} wrap="wrap">
            <Button onClick={() => setReceived(tiynsToTenge(due))}>{t('payment.exact')}</Button>
            {likelyCash(tiynsToTenge(due)).map((sum) => (
              <Button key={sum} onClick={() => setReceived(sum)}>
                {formatMoney(tengeToTiyns(sum))}
              </Button>
            ))}
          </Flex>
          <Alert
            type={short ? 'error' : 'info'}
            title={
              short
                ? t('payment.short', { amount: formatMoney(short) })
                : `${t('payment.change')}: ${formatMoney(change)}`
            }
          />
        </Flex>
      )}

      {method === 'SPLIT' && (
        <Flex vertical gap={10}>
          {TENDERS.map((tender) => (
            <Flex key={tender} gap={8} align="flex-end">
              <label style={{ flex: 1 }}>
                <Text>{t(`payment.${tender}`)}</Text>
                <MoneyInput
                  value={parts[tender] ?? null}
                  onChange={(tenge) => setParts((now) => ({ ...now, [tender]: tenge }))}
                />
              </label>
              <Button
                size="large"
                disabled={unsplit <= 0}
                onClick={() =>
                  setParts((now) => ({
                    ...now,
                    [tender]: (now[tender] ?? 0) + tiynsToTenge(unsplit),
                  }))
                }
              >
                {t('payment.rest')}
              </Button>
            </Flex>
          ))}
          {unsplit !== 0 && (
            <Alert
              type={unsplit < 0 ? 'error' : 'info'}
              title={
                unsplit < 0
                  ? t('payment.tooMuch', { amount: formatMoney(-unsplit) })
                  : t('payment.left', { amount: formatMoney(unsplit) })
              }
            />
          )}
        </Flex>
      )}

      <Button
        type="primary"
        size="large"
        block
        style={{ height: 56, fontSize: 17 }}
        loading={pay.isPending}
        disabled={!ready}
        onClick={() => (confirm ? ask() : pay.mutate())}
      >
        {due > 0 ? `${t('payment.pay')} · ${formatMoney(due)}` : t('payment.closeBill')}
      </Button>
    </Flex>
  );
}
