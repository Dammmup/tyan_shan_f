import { Alert, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { RevenueSummary } from '../../types';
import { formatMoney } from '../../utils/money';
import { FigureTiles } from './FigureTiles';

/**
 * Revenue comes from the bills and payments are counted on their own, so the
 * two must meet. When they do not, the page says so instead of showing a
 * figure nobody can trust.
 */
export function RevenueSummaryCards({ summary }: { summary?: RevenueSummary }) {
  const { t } = useTranslation();
  if (!summary) return null;
  const gap = summary.reconciliationDeltaTiyns;
  const smaller: Array<[string, number]> = [
    [t('report.subtotal'), summary.subtotalTiyns],
    [t('report.discount'), summary.discountTiyns],
    [t('report.service'), summary.serviceChargeTiyns],
    [t('report.prepaid'), summary.prepaidTiyns],
    [t('report.change'), summary.changeTiyns],
  ];

  return (
    <Stack gap="sm">
      <FigureTiles
        figures={[
          [t('report.revenue'), formatMoney(summary.revenueTiyns)],
          [t('report.refunds'), formatMoney(summary.refundsTiyns)],
          [t('report.netRevenue'), formatMoney(summary.netRevenueTiyns)],
          [t('report.orders'), String(summary.ordersCount)],
          [t('report.avgCheck'), formatMoney(summary.averageCheckTiyns)],
          [t('report.guests'), String(summary.guestsCount)],
        ]}
      />
      <Text size="sm" c="#55625b">
        {smaller
          .filter(([, amount]) => amount > 0)
          .map(([label, amount]) => `${label}: ${formatMoney(amount)}`)
          .join(' · ')}
      </Text>
      {gap !== 0 && (
        <Alert color="red">{t('report.notReconciled', { delta: formatMoney(Math.abs(gap)) })}</Alert>
      )}
    </Stack>
  );
}
