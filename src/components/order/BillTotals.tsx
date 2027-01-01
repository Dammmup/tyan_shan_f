import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { OrderSummary } from '../../types';
import { formatMoney, orderDueTiyns } from '../../utils/money';

const { Text } = Typography;

/** How the amount to pay came about, the same on every screen that shows a bill. */
export function BillTotals({ order }: { order: OrderSummary }) {
  const { t } = useTranslation();
  const discount = order.discountTiyns || 0;
  const prepaid = order.prepaidTiyns || 0;

  const line = (label: string, value: string, strong = false) => (
    <Flex key={label} justify="space-between" gap={12}>
      <Text type={strong ? undefined : 'secondary'} strong={strong}>
        {label}
      </Text>
      <Text strong={strong}>{value}</Text>
    </Flex>
  );

  return (
    <Flex vertical gap={6}>
      {line(t('waiter.subtotal'), formatMoney(order.subtotalTiyns))}
      {discount > 0 && line(t('waiter.discount'), `−${formatMoney(discount)}`)}
      {line(t('waiter.service'), formatMoney(order.serviceChargeTiyns || 0))}
      {prepaid > 0 && line(t('waiter.total'), formatMoney(order.totalTiyns), true)}
      {prepaid > 0 && line(t('waiter.prepaid'), `−${formatMoney(prepaid)}`)}
      <Flex justify="space-between" align="baseline" gap={12}>
        <Text strong style={{ fontSize: 17 }}>
          {t('waiter.due')}
        </Text>
        <span className="bill-due">{formatMoney(orderDueTiyns(order))}</span>
      </Flex>
    </Flex>
  );
}
