import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Group, Loader, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { reportsApi, type ReportScopeParams } from '../../api/endpoints';
import { useAuthStore } from '../../stores/authStore';
import type { DashboardOrderSummary } from '../../types';
import { formatMoney } from '../../utils/money';
import { orderPath } from '../../utils/paths';
import { formatDateTime } from '../../utils/time';

const PAGE = 100;

/** Bills one by one: the open ones, or the paid ones of a day or a shift. */
export function OrdersReport({ open, scope }: { open: boolean; scope: ReportScopeParams }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [limit, setLimit] = useState(PAGE);
  const report = useQuery({
    queryKey: ['reports', 'dashboard', scope, limit],
    queryFn: () => reportsApi.dashboard(scope, limit),
    placeholderData: (previous) => previous,
  });
  if (!report.data) return <Loader color="teal" />;
  const { openOrders = [], paidOrders = [], openTotalTiyns = 0, ordersPaid = 0 } = report.data;
  const orders = open ? openOrders : paidOrders;

  const row = (order: DashboardOrderSummary) => (
    <Card key={order._id} padding="md" radius="md" withBorder bg="#faf7f1">
      <Group justify="space-between" wrap="nowrap">
        <div style={{ minWidth: 0 }}>
          <Text fw={700}>
            №{order.number ?? order._id.slice(-6).toUpperCase()} · {order.tableName || '—'}
          </Text>
          <Text size="sm" c="#55625b">
            {[
              order.waiterName,
              formatDateTime(open ? order.createdAt : order.paidAt),
              open ? t(`orderStatus.${order.status}`) : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Group gap={6} mt={4}>
            <Text fw={700} c="#1f6f5b">
              {formatMoney(order.totalTiyns)}
            </Text>
            {(order.methods ?? []).map((m) => (
              <Badge key={m} variant="light">
                {t(`payment.${m}`, { defaultValue: m })}
              </Badge>
            ))}
            {Boolean(order.refundedTiyns) && (
              <Badge color="red" variant="light">
                {t('refund.returned', { amount: formatMoney(order.refundedTiyns) })}
              </Badge>
            )}
            {open && order.precheckPrintedAt && (
              <Badge color="orange" variant="light">
                {t('waiter.precheck')}
              </Badge>
            )}
          </Group>
        </div>
        {open && (
          <Button onClick={() => navigate(orderPath(order._id, user))}>
            {t('waiter.openOrder')}
          </Button>
        )}
      </Group>
    </Card>
  );

  return (
    <Stack gap="sm">
      {open && orders.length > 0 && (
        <Text fw={600}>
          {t('report.openTotal')}: {formatMoney(openTotalTiyns)} ({orders.length})
        </Text>
      )}
      {!orders.length && <Text c="#55625b">{t('app.empty')}</Text>}
      {orders.map(row)}
      {!open && ordersPaid > orders.length && (
        <Button variant="light" loading={report.isFetching} onClick={() => setLimit(limit + PAGE)}>
          {t('app.showMore')}
        </Button>
      )}
    </Stack>
  );
}
