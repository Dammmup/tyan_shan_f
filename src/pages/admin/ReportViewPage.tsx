import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { ReportTable, type ReportColumn } from '../../components/ReportTable';
import { RevenueSummaryCards } from '../../components/RevenueSummaryCards';
import { ReportScopePicker } from '../../components/ReportScopePicker';
import {
  defaultScopeState,
  toScopeParams,
  type ReportScopeState,
} from '../../utils/reportScope';
import { reportsApi, shiftsApi } from '../../api/endpoints';
import { formatMoney } from '../../utils/money';
import { formatDateTime } from '../../utils/time';
import { waiterOrderPath } from '../../utils/paths';
import { useAuthStore } from '../../stores/authStore';
import type { HubReportId } from '../../hub/hubConfig';
import type { DashboardOrderSummary, ReportRow } from '../../types';

const TITLES: Partial<Record<HubReportId, string>> = {
  dashboard: 'hub.revTotal',
  waiters: 'admin.reportWaiters',
  products: 'admin.reportProducts',
  payments: 'admin.reportPayments',
  cancellations: 'admin.reportCancellations',
  shifts: 'admin.reportShifts',
  'paid-orders': 'hub.closedOrders',
  'open-orders': 'admin.openTables',
};

const TABLE_REPORTS: HubReportId[] = ['waiters', 'products', 'payments'];
const SCOPED_REPORTS: HubReportId[] = [
  'dashboard',
  'waiters',
  'products',
  'payments',
  'cancellations',
  'paid-orders',
  'open-orders',
];

export function ReportViewPage() {
  const { reportId = 'dashboard' } = useParams();
  const report = reportId as HubReportId;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [scope, setScope] = useState<ReportScopeState>(defaultScopeState);
  const params = useMemo(() => toScopeParams(scope), [scope]);
  // A shift scope with nothing picked yet would silently report today instead.
  const ready = scope.mode !== 'shift' || Boolean(scope.shiftId);
  const scopeKey = JSON.stringify(params);

  const shiftsQuery = useQuery({
    queryKey: ['shifts', 'list', 'report'],
    queryFn: () => shiftsApi.list(30),
    enabled: report === 'shifts' || scope.mode === 'shift',
  });

  const dashboardQuery = useQuery({
    queryKey: ['reports', 'dashboard', scopeKey],
    queryFn: () => reportsApi.dashboard(params),
    enabled:
      ready &&
      (report === 'dashboard' || report === 'paid-orders' || report === 'open-orders'),
  });

  const tableQuery = useQuery({
    queryKey: ['reports', report, scopeKey],
    queryFn: () => {
      if (report === 'waiters') return reportsApi.waiters(params);
      if (report === 'products') return reportsApi.products(params);
      return reportsApi.payments(params);
    },
    enabled: ready && TABLE_REPORTS.includes(report),
  });

  const cancellationsQuery = useQuery({
    queryKey: ['reports', 'cancellations', scopeKey],
    queryFn: () => reportsApi.cancellations(params),
    enabled: ready && report === 'cancellations',
  });

  const [selectedShift, setSelectedShift] = useState<string | undefined>();
  const shiftDetail = useQuery({
    queryKey: ['reports', 'shift', selectedShift],
    queryFn: () => reportsApi.shift(selectedShift as string),
    enabled: report === 'shifts' && Boolean(selectedShift),
  });

  const columns: ReportColumn[] = useMemo(() => {
    const num = (row: ReportRow, key: string) => row.extra?.[key] as number | undefined;
    if (report === 'products') {
      return [
        { key: 'label', title: t('admin.products'), value: (r) => r.label },
        { key: 'qty', title: t('report.qty'), value: (r) => r.count, numeric: true },
        {
          key: 'gross',
          title: t('report.gross'),
          value: (r) => num(r, 'grossTiyns'),
          money: true,
          secondary: true,
        },
        {
          key: 'discount',
          title: t('report.discountShare'),
          value: (r) => num(r, 'discountTiyns'),
          money: true,
          secondary: true,
        },
        {
          key: 'service',
          title: t('report.serviceShare'),
          value: (r) => num(r, 'serviceTiyns'),
          money: true,
          secondary: true,
        },
        { key: 'net', title: t('report.net'), value: (r) => r.amountTiyns, money: true },
      ];
    }
    if (report === 'payments') {
      return [
        { key: 'label', title: t('admin.reportPayments'), value: (r) => r.label },
        { key: 'count', title: t('report.orders'), value: (r) => r.count, numeric: true },
        {
          key: 'prepaid',
          title: t('report.prepaid'),
          value: (r) => num(r, 'prepaidTiyns'),
          money: true,
          secondary: true,
        },
        { key: 'amount', title: t('report.total'), value: (r) => r.amountTiyns, money: true },
      ];
    }
    return [
      { key: 'label', title: t('auth.name'), value: (r) => r.label },
      { key: 'count', title: t('report.orders'), value: (r) => r.count, numeric: true },
      {
        key: 'guests',
        title: t('report.guests'),
        value: (r) => num(r, 'guests'),
        numeric: true,
        secondary: true,
      },
      {
        key: 'avg',
        title: t('report.avgCheck'),
        value: (r) => num(r, 'averageCheckTiyns'),
        money: true,
        secondary: true,
      },
      { key: 'amount', title: t('report.revenue'), value: (r) => r.amountTiyns, money: true },
    ];
  }, [report, t]);

  const orderCard = (order: DashboardOrderSummary, clickable: boolean) => (
    <Card
      key={order._id}
      padding="md"
      radius="md"
      withBorder
      bg="#faf7f1"
      style={clickable ? { cursor: 'pointer' } : undefined}
      onClick={
        clickable ? () => navigate(waiterOrderPath(order._id, user?.role)) : undefined
      }
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <div style={{ minWidth: 0 }}>
          <Text fw={700}>
            #{order.number ?? order._id.slice(-4)} · {order.tableName || '—'}
          </Text>
          <Text size="sm" c="dimmed">
            {order.waiterName || '—'}
            {order.paidAt ? ` · ${formatDateTime(order.paidAt)}` : ''}
            {clickable ? ` · ${t(`orderStatus.${order.status}`)}` : ''}
          </Text>
          <Group gap={6} mt={6} wrap="wrap">
            <Text fw={600} c="#1f6f5b">
              {formatMoney(order.totalTiyns)}
            </Text>
            {(order.methods || []).map((m) => (
              <Badge key={m} size="sm" variant="light" color="teal">
                {t(`payment.${m}`, { defaultValue: m })}
              </Badge>
            ))}
            {clickable && order.precheckPrintedAt ? (
              <Badge size="sm" variant="light" color="orange">
                {t('waiter.precheck')}
              </Badge>
            ) : null}
          </Group>
        </div>
        {clickable ? (
          <Button
            size="sm"
            color="teal"
            onClick={(e) => {
              e.stopPropagation();
              navigate(waiterOrderPath(order._id, user?.role));
            }}
          >
            {t('waiter.openOrder')}
          </Button>
        ) : null}
      </Group>
    </Card>
  );

  const cancellations = cancellationsQuery.data;

  return (
    <AdminPageFrame
      title={t(TITLES[report] || 'admin.reports')}
      actions={
        SCOPED_REPORTS.includes(report) ? (
          <div style={{ minWidth: 240, flex: '1 1 240px' }}>
            <ReportScopePicker
              value={scope}
              onChange={setScope}
              shifts={shiftsQuery.data}
            />
          </div>
        ) : undefined
      }
    >
      {report === 'dashboard' &&
        (dashboardQuery.isLoading ? (
          <Loader color="teal" />
        ) : (
          <Stack gap="sm">
            <RevenueSummaryCards summary={dashboardQuery.data?.summary} />
            <Text size="sm" c="dimmed">
              {t('report.openTotal')}: {formatMoney(dashboardQuery.data?.openTotalTiyns || 0)} (
              {dashboardQuery.data?.ordersOpen || 0})
            </Text>
          </Stack>
        ))}

      {TABLE_REPORTS.includes(report) && (
        <Stack gap="sm">
          {report === 'payments' && (
            <RevenueSummaryCards summary={tableQuery.data?.summary} />
          )}
          <ReportTable
            rows={tableQuery.data?.rows || []}
            columns={columns}
            loading={tableQuery.isLoading}
          />
        </Stack>
      )}

      {report === 'cancellations' &&
        (cancellationsQuery.isLoading ? (
          <Loader color="teal" />
        ) : (
          <Stack gap="md">
            <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
              {[
                [t('report.cancelledItems'), String(cancellations?.summary.itemsCancelled ?? 0)],
                [
                  t('report.total'),
                  formatMoney(cancellations?.summary.itemsAmountTiyns ?? 0),
                ],
                [t('report.afterSend'), String(cancellations?.summary.itemsAfterSend ?? 0)],
                [
                  t('report.cancelledOrders'),
                  `${cancellations?.summary.ordersCancelled ?? 0} · ${formatMoney(
                    cancellations?.summary.ordersAmountTiyns ?? 0,
                  )}`,
                ],
              ].map(([label, value]) => (
                <Card key={label} padding="sm" radius="md" withBorder bg="#faf7f1">
                  <Text size="xs" c="dimmed">
                    {label}
                  </Text>
                  <Title order={4} mt={4} style={{ fontFamily: 'Fraunces, serif', color: '#143d34' }}>
                    {value}
                  </Title>
                </Card>
              ))}
            </SimpleGrid>

            <Title order={5}>{t('report.byUser')}</Title>
            <ReportTable
              rows={(cancellations?.byUser || []).map((row) => ({
                label: row.name,
                count: row.items,
                amountTiyns: row.amountTiyns,
                extra: { afterSend: row.afterSend },
              }))}
              columns={[
                { key: 'label', title: t('report.cancelledBy'), value: (r) => r.label },
                { key: 'items', title: t('report.qty'), value: (r) => r.count, numeric: true },
                {
                  key: 'afterSend',
                  title: t('report.afterSend'),
                  value: (r) => r.extra?.afterSend,
                  numeric: true,
                },
                { key: 'amount', title: t('report.total'), value: (r) => r.amountTiyns, money: true },
              ]}
            />

            <Title order={5}>{t('report.cancelledItems')}</Title>
            {(cancellations?.items || []).length === 0 ? (
              <Text c="dimmed">{t('report.noCancellations')}</Text>
            ) : (
              <ReportTable
                rows={(cancellations?.items || []).map((row) => ({
                  label: `${row.quantity}× ${row.name}`,
                  amountTiyns: row.lineTotalTiyns,
                  extra: {
                    who: row.cancelledBy,
                    when: formatDateTime(row.cancelledAt),
                    fromStatus: row.fromStatus ?? '—',
                  },
                }))}
                columns={[
                  { key: 'label', title: t('admin.products'), value: (r) => r.label },
                  { key: 'who', title: t('report.cancelledBy'), value: (r) => r.extra?.who },
                  {
                    key: 'fromStatus',
                    title: t('report.fromStatus'),
                    value: (r) => r.extra?.fromStatus,
                    secondary: true,
                  },
                  {
                    key: 'when',
                    title: t('admin.openedAt'),
                    value: (r) => r.extra?.when,
                    secondary: true,
                  },
                  { key: 'amount', title: t('report.total'), value: (r) => r.amountTiyns, money: true },
                ]}
              />
            )}
          </Stack>
        ))}

      {report === 'paid-orders' && (
        <Stack gap="sm">
          {dashboardQuery.isLoading ? (
            <Loader color="teal" />
          ) : (dashboardQuery.data?.paidOrders || []).length === 0 ? (
            <Text c="dimmed">{t('app.empty')}</Text>
          ) : (
            (dashboardQuery.data?.paidOrders || []).map((o) => orderCard(o, false))
          )}
        </Stack>
      )}

      {report === 'open-orders' && (
        <Stack gap="sm">
          {dashboardQuery.isLoading ? (
            <Loader color="teal" />
          ) : (dashboardQuery.data?.openOrders || []).length === 0 ? (
            <Text c="dimmed">{t('app.empty')}</Text>
          ) : (
            (dashboardQuery.data?.openOrders || []).map((o) => orderCard(o, true))
          )}
        </Stack>
      )}

      {report === 'shifts' && (
        <Stack gap="md">
          <Card padding={0} radius="md" withBorder bg="#faf7f1">
            <Table.ScrollContainer minWidth={320}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('admin.openedAt')}</Table.Th>
                    <Table.Th>{t('admin.status')}</Table.Th>
                    <Table.Th ta="right">{t('cashier.openingCash')}</Table.Th>
                    <Table.Th ta="right">{t('cashier.discrepancy')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {(shiftsQuery.data || []).map((row) => (
                    <Table.Tr
                      key={row._id}
                      style={{
                        cursor: 'pointer',
                        background:
                          selectedShift === row._id ? 'rgba(31,111,91,0.1)' : undefined,
                      }}
                      onClick={() => setSelectedShift(row._id)}
                    >
                      <Table.Td>{formatDateTime(row.openedAt)}</Table.Td>
                      <Table.Td>
                        <Badge
                          size="sm"
                          variant="light"
                          color={row.status === 'OPEN' ? 'teal' : 'gray'}
                        >
                          {row.status === 'OPEN'
                            ? t('cashier.openShift')
                            : t('cashier.closeShift')}
                        </Badge>
                      </Table.Td>
                      <Table.Td ta="right">{formatMoney(row.openingCashTiyns || 0)}</Table.Td>
                      <Table.Td ta="right">
                        {row.discrepancyTiyns == null
                          ? '—'
                          : formatMoney(row.discrepancyTiyns)}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>

          {selectedShift && shiftDetail.data ? (
            <Stack gap="sm">
              <RevenueSummaryCards summary={shiftDetail.data.summary} />
              <Card padding="md" radius="md" withBorder bg="#faf7f1">
                <Stack gap={6}>
                  {Object.entries(shiftDetail.data.byMethod || {}).map(([method, row]) => (
                    <Text key={method}>
                      {t(`payment.${method}`, { defaultValue: method })}: {row.count} ·{' '}
                      {formatMoney(row.amountTiyns)}
                    </Text>
                  ))}
                  <Text>
                    {t('cashier.openingCash')}:{' '}
                    {formatMoney(shiftDetail.data.openingCashTiyns || 0)}
                  </Text>
                  <Text>
                    {t('cashier.expected')}:{' '}
                    {shiftDetail.data.expectedCashTiyns == null
                      ? '—'
                      : formatMoney(shiftDetail.data.expectedCashTiyns)}
                  </Text>
                  <Text>
                    {t('cashier.closingCash')}:{' '}
                    {shiftDetail.data.actualCashTiyns == null
                      ? '—'
                      : formatMoney(shiftDetail.data.actualCashTiyns)}
                  </Text>
                  <Text fw={600}>
                    {t('cashier.discrepancy')}:{' '}
                    {shiftDetail.data.discrepancyTiyns == null
                      ? '—'
                      : formatMoney(shiftDetail.data.discrepancyTiyns)}
                  </Text>
                  <Text c="dimmed" size="sm">
                    {t('report.cancelledOrders')}: {shiftDetail.data.cancelledOrders} ·{' '}
                    {formatMoney(shiftDetail.data.cancelledTotalTiyns)}
                  </Text>
                  {shiftDetail.data.shift.fiscalZReportNumber ? (
                    <Badge color="teal" variant="light">
                      {t('cashier.zReportDone', {
                        number: shiftDetail.data.shift.fiscalZReportNumber,
                      })}
                    </Badge>
                  ) : shiftDetail.data.shift.fiscalError ? (
                    <Badge color="red" variant="light">
                      {t('cashier.zReportFailed')}: {shiftDetail.data.shift.fiscalError}
                    </Badge>
                  ) : null}
                </Stack>
              </Card>
            </Stack>
          ) : (
            <Text c="dimmed">{t('admin.selectShift')}</Text>
          )}
        </Stack>
      )}
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default ReportViewPage;
