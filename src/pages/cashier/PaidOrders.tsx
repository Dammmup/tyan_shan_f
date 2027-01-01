import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, Empty, Flex, Spin, Tag, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { paymentsApi, reportsApi } from '../../api/endpoints';
import { RefundModal } from '../../components/RefundModal';
import { useAuthStore } from '../../stores/authStore';
import type { DashboardOrderSummary } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/money';
import { hasPermission } from '../../utils/roles';
import { formatDateTime } from '../../utils/time';

const { Text } = Typography;

const PAGE = 50;

/** Today's closed bills: print the receipt again, or give the money back. */
export function PaidOrders() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const mayRefund = hasPermission(user, 'PAYMENT_REFUND');
  const [limit, setLimit] = useState(PAGE);
  const [refunding, setRefunding] = useState<DashboardOrderSummary | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'paid', limit],
    queryFn: () => reportsApi.dashboard(undefined, limit),
    refetchInterval: 60_000,
  });
  const orders = data?.paidOrders ?? [];
  const hidden = (data?.ordersPaid ?? 0) - orders.length;

  const print = useMutation({
    mutationFn: async (orderId: string) => {
      const receipts = await paymentsApi.receipts(orderId);
      if (!receipts.length) throw new Error(t('fiscal.noReceipt'));
      for (const receipt of receipts) await paymentsApi.printReceipt(receipt.id);
    },
    onSuccess: () => message.success(t('fiscal.printing')),
    onError: (error) =>
      message.error(apiMessage(error, error instanceof Error ? error.message : undefined), 5),
  });

  if (isLoading) return <Spin />;
  if (!orders.length) return <Empty description={t('app.empty')} />;

  const titleOf = (o: DashboardOrderSummary) => `${o.tableName || '—'} · №${o.number ?? ''}`;

  return (
    <Flex vertical gap={10}>
      {orders.map((order) => (
        <div key={order._id} className="order-row">
          <Flex justify="space-between" gap={12} align="flex-start">
            <div style={{ minWidth: 0 }}>
              <Text strong>{titleOf(order)}</Text>
              <br />
              <Text type="secondary">
                {order.waiterName}
                {order.paidAt ? ` · ${formatDateTime(order.paidAt)}` : ''}
              </Text>
            </div>
            <Flex vertical align="flex-end" gap={4}>
              <Text strong>{formatMoney(order.totalTiyns)}</Text>
              {(order.refundedTiyns || 0) > 0 && (
                <Tag color="red" style={{ margin: 0 }}>
                  {t('refund.returned', { amount: formatMoney(order.refundedTiyns) })}
                </Tag>
              )}
            </Flex>
          </Flex>
          <Flex gap={8} wrap="wrap" style={{ marginTop: 8 }}>
            <Button
              loading={print.isPending && print.variables === order._id}
              onClick={() => print.mutate(order._id)}
            >
              {t('fiscal.printAgain')}
            </Button>
            {mayRefund && (order.refundedTiyns || 0) < order.totalTiyns && (
              <Button danger onClick={() => setRefunding(order)}>
                {t('refund.title')}
              </Button>
            )}
          </Flex>
        </div>
      ))}
      {hidden > 0 && (
        <Button block onClick={() => setLimit((n) => n + PAGE)}>
          {t('app.showMore', { count: hidden })}
        </Button>
      )}
      <RefundModal
        orderId={refunding?._id ?? null}
        title={refunding ? titleOf(refunding) : ''}
        onClose={() => setRefunding(null)}
      />
    </Flex>
  );
}
