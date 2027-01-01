import { useQuery } from '@tanstack/react-query';
import { Alert, Loader, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { reportsApi, type ReportScopeParams } from '../../api/endpoints';
import { formatMoney } from '../../utils/money';
import { RevenueSummaryCards } from './RevenueSummaryCards';

export function RevenueReport({ scope }: { scope: ReportScopeParams }) {
  const { t } = useTranslation();
  const report = useQuery({
    queryKey: ['reports', 'dashboard', scope],
    queryFn: () => reportsApi.dashboard(scope),
  });
  if (!report.data) return <Loader color="teal" />;
  const { summary, openTotalTiyns = 0, ordersOpen = 0, unreturnedDepositsTiyns = 0 } = report.data;
  return (
    <Stack gap="sm">
      <RevenueSummaryCards summary={summary} />
      <Text c="#55625b">
        {t('report.openTotal')}: {formatMoney(openTotalTiyns)} ({ordersOpen})
      </Text>
      {unreturnedDepositsTiyns > 0 && (
        <Alert color="orange">
          {t('report.unreturnedDeposits', { amount: formatMoney(unreturnedDepositsTiyns) })}
        </Alert>
      )}
    </Stack>
  );
}
