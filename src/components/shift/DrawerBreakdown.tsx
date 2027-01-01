import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { DrawerState } from '../../types';
import { formatMoney } from '../../utils/money';

const { Text } = Typography;

/** How much cash the drawer should hold, and why. */
export function DrawerBreakdown({ drawer }: { drawer: DrawerState }) {
  const { t } = useTranslation();
  const rows: Array<[string, number]> = [
    [t('cashier.openingCash'), drawer.openingTiyns],
    [t('cashier.cashSales'), drawer.salesCashTiyns],
    [t('cashier.cashRefunds'), -drawer.refundsCashTiyns],
    [t('cashier.cashIn'), drawer.cashInTiyns],
    [t('cashier.cashOut'), -drawer.cashOutTiyns],
  ];
  return (
    <Flex vertical gap={4}>
      {rows
        .filter(([, amount], index) => index === 0 || amount !== 0)
        .map(([label, amount]) => (
          <Flex key={label} justify="space-between" gap={12}>
            <Text type="secondary">{label}</Text>
            <Text>
              {amount < 0 ? '−' : ''}
              {formatMoney(Math.abs(amount))}
            </Text>
          </Flex>
        ))}
      <Flex justify="space-between" gap={12}>
        <Text strong>{t('cashier.expected')}</Text>
        <Text strong>{formatMoney(drawer.expectedTiyns)}</Text>
      </Flex>
    </Flex>
  );
}
