import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Descriptions,
  Flex,
  InputNumber,
  Modal,
  Radio,
  Typography,
  message,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '../api/endpoints';
import { apiMessage } from '../utils/apiError';
import { formatMoney, orderDueTiyns, tengeToTiyns, tiynsToTenge } from '../utils/money';
import type { Order, PaymentMethod } from '../types';

const { Text } = Typography;

/**
 * Settle a check where the guest is sitting.
 *
 * The waiter walking to the till and queueing behind the cashier is the thing
 * this app exists to remove, so the same CASH / CARD / SPLIT flow the cashier
 * screen offers lives here too. Opening and closing the shift deliberately
 * stays with the cashier — the drawer remains one person's responsibility.
 */
export function TakePaymentModal({
  open,
  order,
  onClose,
  onPaid,
}: {
  open: boolean;
  order: Order;
  onClose: () => void;
  onPaid?: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const dueTiyns = orderDueTiyns(order);

  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [receivedTenge, setReceivedTenge] = useState(0);
  const [cashPartTenge, setCashPartTenge] = useState(0);
  const [cardPartTenge, setCardPartTenge] = useState(0);

  useEffect(() => {
    if (!open) return;
    const tenge = tiynsToTenge(dueTiyns);
    setReceivedTenge(tenge);
    setCashPartTenge(Math.floor(tenge / 2));
    setCardPartTenge(tenge - Math.floor(tenge / 2));
  }, [open, dueTiyns]);

  const splitTotalTiyns = tengeToTiyns(cashPartTenge) + tengeToTiyns(cardPartTenge);
  const splitMismatch = method === 'SPLIT' && splitTotalTiyns !== dueTiyns;
  const changeTiyns =
    method === 'CASH' ? Math.max(0, tengeToTiyns(receivedTenge) - dueTiyns) : 0;

  const pay = useMutation({
    mutationFn: () => {
      if (method === 'SPLIT') {
        return paymentsApi.create({
          orderId: order._id,
          method: 'SPLIT',
          amountTiyns: dueTiyns,
          splits: [
            { method: 'CASH', amountTiyns: tengeToTiyns(cashPartTenge) },
            { method: 'CARD', amountTiyns: tengeToTiyns(cardPartTenge) },
          ],
        });
      }
      if (method === 'CASH') {
        const received = tengeToTiyns(receivedTenge);
        return paymentsApi.create({
          orderId: order._id,
          method: 'CASH',
          amountTiyns: dueTiyns,
          receivedCashTiyns: received >= dueTiyns ? received : dueTiyns,
        });
      }
      return paymentsApi.create({
        orderId: order._id,
        method: 'CARD',
        amountTiyns: dueTiyns,
      });
    },
    onSuccess: async (res) => {
      const payment = (res as {
        payment?: { fiscalReceiptNo?: string; fiscalStatus?: string; fiscalError?: string };
      })?.payment;
      if (payment?.fiscalStatus === 'ERROR') {
        message.error(`${t('cashier.unsentReceipts')}: ${payment.fiscalError || ''}`);
      } else {
        message.success(
          payment?.fiscalReceiptNo
            ? `${t('app.success')} · ${t('cashier.fiscalReceipt')}: ${payment.fiscalReceiptNo}`
            : t('app.success'),
        );
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['order', order._id] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['tables'] }),
      ]);
      onClose();
      onPaid?.();
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={t('waiter.payAtTable')}
      footer={null}
      destroyOnHidden
    >
      <Flex vertical gap={12}>
        <Descriptions
          size="small"
          column={1}
          items={[
            { key: 'total', label: t('payment.total'), children: formatMoney(order.totalTiyns) },
            ...(order.prepaidTiyns
              ? [
                  {
                    key: 'prepaid',
                    label: t('report.prepaid'),
                    children: `−${formatMoney(order.prepaidTiyns)}`,
                  },
                ]
              : []),
            {
              key: 'due',
              label: t('payment.amount'),
              children: <Text strong>{formatMoney(dueTiyns)}</Text>,
            },
          ]}
        />

        <Radio.Group
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          buttonStyle="solid"
          size="large"
          style={{ width: '100%', display: 'flex' }}
        >
          <Radio.Button value="CASH" style={{ flex: 1, textAlign: 'center' }}>
            {t('payment.CASH')}
          </Radio.Button>
          <Radio.Button value="CARD" style={{ flex: 1, textAlign: 'center' }}>
            {t('payment.CARD')}
          </Radio.Button>
          <Radio.Button value="SPLIT" style={{ flex: 1, textAlign: 'center' }}>
            {t('payment.SPLIT')}
          </Radio.Button>
        </Radio.Group>

        {method === 'CASH' && (
          <>
            <label>
              <Text type="secondary">{t('payment.received')}</Text>
              <InputNumber
                min={0}
                value={receivedTenge}
                onChange={(v) => setReceivedTenge(Number(v) || 0)}
                size="large"
                style={{ width: '100%' }}
                addonAfter="₸"
              />
            </label>
            <Alert
              type="info"
              title={`${t('payment.change')}: ${formatMoney(changeTiyns)}`}
            />
          </>
        )}

        {method === 'SPLIT' && (
          <>
            <label>
              <Text type="secondary">{t('payment.cashPart')}</Text>
              <InputNumber
                min={0}
                value={cashPartTenge}
                onChange={(v) => setCashPartTenge(Number(v) || 0)}
                size="large"
                style={{ width: '100%' }}
                addonAfter="₸"
              />
            </label>
            <label>
              <Text type="secondary">{t('payment.cardPart')}</Text>
              <InputNumber
                min={0}
                value={cardPartTenge}
                onChange={(v) => setCardPartTenge(Number(v) || 0)}
                size="large"
                style={{ width: '100%' }}
                addonAfter="₸"
              />
            </label>
            {splitMismatch && (
              <Alert
                type="warning"
                showIcon
                title={`${formatMoney(splitTotalTiyns)} ≠ ${formatMoney(dueTiyns)}`}
              />
            )}
          </>
        )}

        <Button
          type="primary"
          size="large"
          block
          style={{ height: 52 }}
          loading={pay.isPending}
          disabled={splitMismatch}
          onClick={() => pay.mutate()}
        >
          {t('payment.pay')} · {formatMoney(dueTiyns)}
        </Button>
      </Flex>
    </Modal>
  );
}
