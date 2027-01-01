import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Empty, Flex, Modal, Spin, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { discountsApi } from '../api/endpoints';
import { useHousePolicy } from '../hooks/useRestaurant';
import { useAuthStore } from '../stores/authStore';
import type { Discount, OrderSummary } from '../types';
import { apiMessage } from '../utils/apiError';
import { formatMoney } from '../utils/money';
import { discountLimit } from '../utils/roles';

const { Text } = Typography;

interface Props {
  open: boolean;
  order: OrderSummary;
  onClose: () => void;
}

/** One tap on a discount applies it; a discount over the person's limit is greyed out. */
export function ApplyDiscountModal({ open, order, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const limit = discountLimit(
    useAuthStore((s) => s.user),
    useHousePolicy(),
  );
  const { data, isLoading } = useQuery({
    queryKey: ['discounts'],
    queryFn: discountsApi.list,
    enabled: open,
  });
  const discounts = (data ?? []).filter((d) => d.isActive !== false);

  const change = useMutation({
    mutationFn: (discountId: string | null) =>
      discountId
        ? discountsApi.apply(order._id, discountId)
        : discountsApi.removeFromOrder(order._id),
    onSuccess: () => {
      message.success(t('app.success'));
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: () =>
      Promise.all(
        ['order', 'orders'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });

  const percentOf = (d: Discount) =>
    d.type === 'PERCENT' ? d.value : (d.value / Math.max(1, order.subtotalTiyns)) * 100;

  return (
    <Modal
      open={open}
      title={`${t('waiter.discount')} · ${order.tableName ?? ''}`}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      <Flex vertical gap={10}>
        <Text type="secondary">
          {t('waiter.applyDiscountHint')}
          {limit < 100 ? ` ${t('waiter.discountLimit', { percent: limit })}` : ''}
        </Text>
        {isLoading && <Spin />}
        {!isLoading && !discounts.length && <Empty description={t('waiter.noDiscounts')} />}
        {discounts.map((d) => (
          <Button
            key={d._id}
            size="large"
            block
            disabled={percentOf(d) > limit}
            loading={change.isPending && change.variables === d._id}
            onClick={() => change.mutate(d._id)}
            style={{ justifyContent: 'space-between' }}
          >
            <span>{d.name}</span>
            <span>−{d.type === 'PERCENT' ? `${d.value}%` : formatMoney(d.value)}</span>
          </Button>
        ))}
        {(order.discountTiyns || 0) > 0 && (
          <Button
            size="large"
            block
            danger
            loading={change.isPending && change.variables === null}
            onClick={() => change.mutate(null)}
          >
            {t('waiter.removeDiscount')} (−{formatMoney(order.discountTiyns || 0)})
          </Button>
        )}
      </Flex>
    </Modal>
  );
}
