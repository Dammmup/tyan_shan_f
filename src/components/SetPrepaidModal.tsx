import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Flex, Input, Modal, Segmented, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import type { OrderSummary, Tender } from '../types';
import { apiMessage } from '../utils/apiError';
import { formatMoney, tengeToTiyns, TENDERS, tiynsToTenge } from '../utils/money';
import { hasPermission } from '../utils/roles';
import { MoneyInput } from './MoneyInput';

const { Text } = Typography;

interface Props {
  open: boolean;
  order: OrderSummary;
  onClose: () => void;
}

export function SetPrepaidModal({ open, order, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const now = order.prepaidTiyns || 0;
  const [tenge, setTenge] = useState<number | null>(0);
  const [method, setMethod] = useState<Tender>('CASH');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setTenge(now ? tiynsToTenge(now) : null);
    setMethod(order.prepaidMethod ?? 'CASH');
    setNote(order.prepaidNote || '');
  }, [open, order._id, now, order.prepaidMethod, order.prepaidNote]);

  const amount = tengeToTiyns(tenge ?? 0);
  const difference = amount - now;
  const mayReturn = hasPermission(user, 'PAYMENT_REFUND');

  const save = useMutation({
    mutationFn: () =>
      ordersApi.setPrepaid(order._id, {
        amountTiyns: amount,
        method: amount > 0 ? method : undefined,
        note: note.trim() || undefined,
      }),
    onSuccess: () => {
      message.success(t('app.success'));
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: () =>
      Promise.all(
        ['order', 'orders', 'shift', 'fiscal'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });

  return (
    <Modal
      open={open}
      title={`${t('waiter.prepaid')} · ${order.tableName ?? ''}`}
      onCancel={onClose}
      onOk={() => save.mutate()}
      confirmLoading={save.isPending}
      okText={t('app.save')}
      okButtonProps={{ disabled: !difference || (difference < 0 && !mayReturn) }}
      destroyOnHidden
    >
      <Flex vertical gap={12}>
        <Text type="secondary">{t('waiter.prepaidHint')}</Text>
        <MoneyInput value={tenge} onChange={setTenge} />
        <Segmented<Tender>
          block
          size="large"
          value={method}
          onChange={setMethod}
          options={TENDERS.map((value) => ({ value, label: t(`payment.${value}`) }))}
        />
        <Input
          placeholder={t('cashier.cashComment')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          size="large"
        />
        {now > 0 && difference > 0 && (
          <Alert type="info" title={t('waiter.depositMore', { amount: formatMoney(difference) })} />
        )}
        {difference < 0 && (
          <Alert
            type={mayReturn ? 'warning' : 'error'}
            showIcon
            title={
              mayReturn
                ? t('waiter.depositReturn', { amount: formatMoney(-difference) })
                : t('waiter.depositReturnDenied')
            }
          />
        )}
      </Flex>
    </Modal>
  );
}
