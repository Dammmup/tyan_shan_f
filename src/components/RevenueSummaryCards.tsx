import { Alert, Card, SimpleGrid, Text, Title } from '@mantine/core';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../utils/money';
import type { RevenueSummary } from '../types';

/**
 * The reconciliation line is the point of this block: revenue is derived from
 * order totals and payments are counted independently, so a non-zero delta means
 * the two disagree and the numbers below cannot be trusted. Showing it beats
 * quietly presenting a figure that does not add up.
 */
export function RevenueSummaryCards({ summary }: { summary?: RevenueSummary }) {
  const { t } = useTranslation();
  if (!summary) return null;

  const delta = summary.reconciliationDeltaTiyns;
  const tiles: Array<[string, string]> = [
    [t('report.revenue'), formatMoney(summary.revenueTiyns)],
    [t('report.orders'), String(summary.ordersCount)],
    [t('report.avgCheck'), formatMoney(summary.averageCheckTiyns)],
    [t('report.guests'), String(summary.guestsCount)],
    [t('report.subtotal'), formatMoney(summary.subtotalTiyns)],
    [t('report.discount'), formatMoney(summary.discountTiyns)],
    [t('report.service'), formatMoney(summary.serviceChargeTiyns)],
    [t('report.payments'), formatMoney(summary.paymentsTiyns)],
  ];

  return (
    <>
      <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
        {tiles.map(([label, value]) => (
          <Card key={label} padding="sm" radius="md" withBorder bg="#faf7f1">
            <Text size="xs" c="dimmed" lineClamp={2}>
              {label}
            </Text>
            <Title
              order={4}
              mt={4}
              style={{
                fontFamily: 'Fraunces, serif',
                color: '#143d34',
                fontSize: 'clamp(1rem, 4.5vw, 1.25rem)',
                wordBreak: 'break-word',
              }}
            >
              {value}
            </Title>
          </Card>
        ))}
      </SimpleGrid>

      {summary.prepaidTiyns > 0 || summary.changeTiyns > 0 ? (
        <Text size="sm" c="dimmed">
          {t('report.prepaid')}: {formatMoney(summary.prepaidTiyns)} ·{' '}
          {t('report.change')}: {formatMoney(summary.changeTiyns)}
        </Text>
      ) : null}

      <Alert
        variant="light"
        color={delta === 0 ? 'teal' : 'red'}
        icon={delta === 0 ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />}
      >
        {delta === 0
          ? t('report.reconciled')
          : t('report.notReconciled', { delta: formatMoney(delta) })}
      </Alert>
    </>
  );
}
