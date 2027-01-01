import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Divider, Flex, Typography } from 'antd';
import { PercentageOutlined, WalletOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '../../api/endpoints';
import { ApplyDiscountModal } from '../../components/ApplyDiscountModal';
import { BillTotals } from '../../components/order/BillTotals';
import { SetPrepaidModal } from '../../components/SetPrepaidModal';
import { useHousePolicy } from '../../hooks/useRestaurant';
import { useAuthStore } from '../../stores/authStore';
import type { OrderSummary } from '../../types';
import { formatMoney } from '../../utils/money';
import { canReduceBill, hasPermission } from '../../utils/roles';

const { Text, Title } = Typography;

/** The bill being paid: what was eaten, how the total came about, then the money. */
export function OpenOrderCard({ order, children }: { order: OrderSummary; children: ReactNode }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const policy = useHousePolicy();
  const [dialog, setDialog] = useState<'discount' | 'prepaid' | null>(null);

  const { data } = useQuery({
    queryKey: ['order', order._id],
    queryFn: () => ordersApi.get(order._id),
  });
  const items = (data?.items ?? []).filter((i) => i.status !== 'CANCELLED');

  return (
    <Flex vertical gap={12}>
      <Title level={3} style={{ margin: 0 }}>
        {order.tableName} <Text type="secondary">№{order.number}</Text>
      </Title>
      <div className="bill-lines">
        {items.map((item) => (
          <Flex key={item._id} justify="space-between" gap={12}>
            <Text>
              {item.quantity}× {item.nameSnapshot}
            </Text>
            <Text>{formatMoney(item.lineTotalTiyns)}</Text>
          </Flex>
        ))}
      </div>
      <Divider style={{ margin: 0 }} />
      <BillTotals order={order} />
      <Flex gap={8} wrap="wrap">
        {hasPermission(user, 'ORDER_DISCOUNT') && canReduceBill(user, order, policy) && (
          <Button icon={<PercentageOutlined />} onClick={() => setDialog('discount')}>
            {t('waiter.discount')}
          </Button>
        )}
        <Button icon={<WalletOutlined />} onClick={() => setDialog('prepaid')}>
          {t('waiter.prepaid')}
        </Button>
      </Flex>
      {children}
      <ApplyDiscountModal
        open={dialog === 'discount'}
        order={order}
        onClose={() => setDialog(null)}
      />
      <SetPrepaidModal open={dialog === 'prepaid'} order={order} onClose={() => setDialog(null)} />
    </Flex>
  );
}
