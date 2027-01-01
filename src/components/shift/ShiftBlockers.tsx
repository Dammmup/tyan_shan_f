import { Alert, Button, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ShiftCloseBlockers } from '../../types';
import { formatMoney } from '../../utils/money';
import { UnsentReceipts } from './UnsentReceipts';

const { Text } = Typography;

interface Props {
  blockers: ShiftCloseBlockers;
  onOpenOrder: (orderId: string) => void;
}

/**
 * What needs a person before the shift can close: bills that are printed but
 * not paid, and receipts the OFD refused. The fix is one tap away here rather
 * than hidden behind an error toast.
 */
export function ShiftBlockers({ blockers, onOpenOrder }: Props) {
  const { t } = useTranslation();
  const { pendingOrders, unsentReceipts } = blockers;
  if (!pendingOrders.length && !unsentReceipts.length) return null;

  return (
    <Flex vertical gap={12} style={{ marginBottom: 16 }}>
      {pendingOrders.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={t('cashier.pendingSettlement')}
          description={
            <Flex vertical gap={8}>
              <Text type="secondary">{t('cashier.pendingSettlementHint')}</Text>
              <Flex gap={8} wrap="wrap">
                {pendingOrders.map((o) => (
                  <Button key={o.orderId} onClick={() => onOpenOrder(o.orderId)}>
                    {o.tableName} · {formatMoney(o.totalTiyns)}
                  </Button>
                ))}
              </Flex>
            </Flex>
          }
        />
      )}
      {unsentReceipts.length > 0 && (
        <Alert
          type={unsentReceipts.some((r) => r.status === 'ERROR') ? 'error' : 'info'}
          showIcon
          title={`${t('cashier.unsentReceipts')}: ${unsentReceipts.length}`}
          description={<UnsentReceipts receipts={unsentReceipts} />}
        />
      )}
    </Flex>
  );
}
