import { useQuery } from '@tanstack/react-query';
import { Loader, Stack, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { reportsApi, type ReportScopeParams } from '../../api/endpoints';
import { formatMoney } from '../../utils/money';
import { formatDateTime } from '../../utils/time';
import { FigureTiles } from './FigureTiles';
import { ReportTable } from './ReportTable';

export function CancellationsReport({ scope }: { scope: ReportScopeParams }) {
  const { t } = useTranslation();
  const report = useQuery({
    queryKey: ['reports', 'cancellations', scope],
    queryFn: () => reportsApi.cancellations(scope),
  });
  if (!report.data) return <Loader color="teal" />;
  const { summary, byUser, items } = report.data;

  return (
    <Stack gap="md">
      <FigureTiles
        figures={[
          [
            t('report.cancelledItems'),
            `${summary.itemsCancelled} · ${formatMoney(summary.itemsAmountTiyns)}`,
          ],
          [t('report.afterSend'), String(summary.itemsAfterSend)],
          [
            t('report.cancelledOrders'),
            `${summary.ordersCancelled} · ${formatMoney(summary.ordersAmountTiyns)}`,
          ],
        ]}
      />
      {byUser.length > 0 && (
        <>
          <Title order={4}>{t('report.byUser')}</Title>
          <ReportTable
            rows={byUser}
            rowKey={(r) => r.userId || r.name}
            columns={[
              { key: 'name', title: t('report.cancelledBy'), value: (r) => r.name },
              { key: 'items', title: t('report.qty'), value: (r) => r.items, kind: 'number' },
              { key: 'after', title: t('report.afterSend'), value: (r) => r.afterSend, kind: 'number' },
              { key: 'sum', title: t('report.total'), value: (r) => r.amountTiyns, kind: 'money' },
            ]}
          />
        </>
      )}
      <Title order={4}>{t('report.cancelledItems')}</Title>
      <ReportTable
        rows={items}
        rowKey={(r) => r._id}
        columns={[
          { key: 'name', title: t('admin.products'), value: (r) => `${r.quantity} × ${r.name}` },
          { key: 'who', title: t('report.cancelledBy'), value: (r) => r.cancelledBy },
          {
            key: 'from',
            title: t('report.fromStatus'),
            value: (r) => r.fromStatus && t(`itemStatus.${r.fromStatus}`),
            secondary: true,
          },
          {
            key: 'when',
            title: t('audit.when'),
            value: (r) => formatDateTime(r.cancelledAt),
            secondary: true,
          },
          { key: 'sum', title: t('report.total'), value: (r) => r.lineTotalTiyns, kind: 'money' },
        ]}
      />
    </Stack>
  );
}
