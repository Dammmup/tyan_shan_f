import { Alert, Button, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../utils/money';
import { formatDateTime } from '../utils/time';
import type { ShiftCloseBlockers } from '../types';

const { Text } = Typography;

/**
 * Everything standing between the cashier and a closed shift, in one place.
 *
 * Two things block a close: a table whose bill was printed but whose payment was
 * never recorded, and a check the OFD has not accepted. Both mean money is
 * unaccounted for at the moment the Z-report would be taken, so the fix has to
 * be one tap away rather than hidden behind an error toast.
 */
export function ShiftCloseChecklist({
  blockers,
  onOpenOrder,
  onRetryFiscal,
  retrying,
}: {
  blockers: ShiftCloseBlockers;
  onOpenOrder: (orderId: string) => void;
  onRetryFiscal: (paymentId: string) => void;
  retrying?: boolean;
}) {
  const { t } = useTranslation();
  const { pendingOrders, unsentReceipts } = blockers;

  return (
    <Alert
      type="warning"
      showIcon
      title={t('cashier.closeBlocked')}
      description={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {pendingOrders.length > 0 && (
            <div>
              <Text strong>{t('cashier.pendingSettlement')}</Text>
              <div style={{ color: 'rgba(0,0,0,0.55)', fontSize: 13, marginBottom: 6 }}>
                {t('cashier.pendingSettlementHint')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {pendingOrders.map((o) => (
                  <Button
                    key={o.orderId}
                    size="small"
                    onClick={() => onOpenOrder(o.orderId)}
                  >
                    {o.tableName} · {formatMoney(o.totalTiyns)}
                    {o.precheckPrintedAt ? ` · ${formatDateTime(o.precheckPrintedAt)}` : ''}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {unsentReceipts.length > 0 && (
            <div>
              <Text strong>{t('cashier.unsentReceipts')}</Text>
              <div style={{ color: 'rgba(0,0,0,0.55)', fontSize: 13, marginBottom: 6 }}>
                {t('cashier.unsentReceiptsHint')}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {unsentReceipts.map((r) => (
                  <div
                    key={r.paymentId}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Text>{formatMoney(r.amountTiyns)}</Text>
                    {r.error ? (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {r.error}
                      </Text>
                    ) : null}
                    <Button
                      size="small"
                      type="primary"
                      loading={retrying}
                      onClick={() => onRetryFiscal(r.paymentId)}
                    >
                      {t('cashier.retryFiscal')}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
