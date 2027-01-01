import { useQuery } from '@tanstack/react-query';
import { Stack } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { reportsApi, type ReportScopeParams } from '../../api/endpoints';
import type { ReportRow } from '../../types';
import { ReportTable, type ReportColumn } from './ReportTable';
import { RevenueSummaryCards } from './RevenueSummaryCards';

export type FiguresKind = 'waiters' | 'products' | 'payments';

/** By waiters, by dishes, by means of payment: the same table, other columns. */
export function FiguresReport({ kind, scope }: { kind: FiguresKind; scope: ReportScopeParams }) {
  const { t } = useTranslation();
  const report = useQuery({
    queryKey: ['reports', kind, scope],
    queryFn: () => reportsApi[kind](scope),
  });
  const total = report.data?.total;

  const extra = (key: string, title: string, money = true): ReportColumn<ReportRow> => ({
    key,
    title: t(title),
    value: (r) => r.extra?.[key],
    kind: money ? 'money' : 'number',
    secondary: true,
  });
  const count: ReportColumn<ReportRow> = {
    key: 'count',
    // A bill paid in two ways counts once for each, so these are not bills.
    title: t(
      { products: 'report.qty', payments: 'report.paymentsCount', waiters: 'report.orders' }[kind],
    ),
    value: (r) => r.count,
    total: total?.count,
    kind: 'number',
  };
  const refunds: ReportColumn<ReportRow> = {
    key: 'refunds',
    title: t('report.refunds'),
    value: (r) => r.refundsTiyns,
    total: total?.refundsTiyns,
    kind: 'money',
    secondary: true,
  };
  const net: ReportColumn<ReportRow> = {
    key: 'net',
    title: t('report.net'),
    value: (r) => r.netTiyns,
    total: total?.netTiyns,
    kind: 'money',
  };
  const gross = (title: string): ReportColumn<ReportRow> => ({
    key: 'amount',
    title: t(title),
    value: (r) => r.amountTiyns,
    total: total?.amountTiyns,
    kind: 'money',
    secondary: true,
  });

  const columns: Record<FiguresKind, Array<ReportColumn<ReportRow>>> = {
    waiters: [
      { key: 'label', title: t('auth.name'), value: (r) => r.label },
      count,
      extra('guests', 'report.guests', false),
      { ...extra('averageCheckTiyns', 'report.avgCheck'), total: total?.averageCheckTiyns },
      gross('report.revenue'),
      refunds,
      net,
    ],
    products: [
      { key: 'label', title: t('admin.products'), value: (r) => r.label },
      count,
      gross('report.gross'),
      extra('discountTiyns', 'report.discountShare'),
      extra('serviceTiyns', 'report.serviceShare'),
      refunds,
      net,
    ],
    payments: [
      {
        key: 'label',
        title: t('admin.reportPayments'),
        value: (r) => t(`payment.${r.label}`, { defaultValue: r.label }),
      },
      count,
      extra('prepaidTiyns', 'report.prepaid'),
      gross('report.received'),
      refunds,
      net,
    ],
  };

  return (
    <Stack gap="sm">
      {kind === 'payments' && <RevenueSummaryCards summary={report.data?.summary} />}
      <ReportTable
        rows={report.data?.rows ?? []}
        rowKey={(r) => r.key}
        columns={columns[kind]}
        loading={report.isLoading}
      />
    </Stack>
  );
}
