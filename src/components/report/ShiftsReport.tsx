import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Card, Group, Loader, Stack, Text, UnstyledButton } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { reportsApi, shiftsApi } from '../../api/endpoints';
import type { Shift, ShiftReport } from '../../types';
import { formatMoney } from '../../utils/money';
import { formatDateTime } from '../../utils/time';
import { RevenueSummaryCards } from './RevenueSummaryCards';

const SHOWN = 30;

/** What the count of the drawer came to, in a word and not in a sign. */
function useDrawerVerdict() {
  const { t } = useTranslation();
  return (gap?: number | null): { text: string; color: string } | null => {
    if (gap === undefined || gap === null) return null;
    if (gap === 0) return { text: t('cashier.drawerMatches'), color: 'teal' };
    return {
      text: t(gap > 0 ? 'cashier.shortage' : 'cashier.surplus', {
        amount: formatMoney(Math.abs(gap)),
      }),
      color: gap > 0 ? 'red' : 'orange',
    };
  };
}

export function ShiftsReport() {
  const { t } = useTranslation();
  const verdictOf = useDrawerVerdict();
  const [openId, setOpenId] = useState<string | null>(null);
  const shifts = useQuery({
    queryKey: ['shifts', 'list', SHOWN],
    queryFn: () => shiftsApi.list(SHOWN),
  });
  if (!shifts.data) return <Loader color="teal" />;
  if (!shifts.data.length) return <Text c="#55625b">{t('app.empty')}</Text>;

  const row = (shift: Shift) => {
    const verdict = verdictOf(shift.discrepancyTiyns);
    const expanded = openId === shift._id;
    return (
      <Card key={shift._id} padding={0} radius="md" withBorder bg="#faf7f1">
        <UnstyledButton
          p="md"
          w="100%"
          aria-expanded={expanded}
          onClick={() => setOpenId(expanded ? null : shift._id)}
        >
          <Group justify="space-between">
            <div>
              <Text fw={700}>
                {formatDateTime(shift.openedAt)}
                {shift.closedAt ? ` → ${formatDateTime(shift.closedAt)}` : ''}
              </Text>
              {shift.openedByName && (
                <Text size="sm" c="#55625b">
                  {shift.openedByName}
                </Text>
              )}
            </div>
            {shift.status === 'OPEN' ? (
              <Badge variant="light">{t('cashier.shiftIsOpen')}</Badge>
            ) : (
              verdict && (
                <Badge variant="light" color={verdict.color}>
                  {verdict.text}
                </Badge>
              )
            )}
          </Group>
        </UnstyledButton>
        {expanded && (
          <div style={{ padding: '0 16px 16px' }}>
            <ShiftDetails id={shift._id} />
          </div>
        )}
      </Card>
    );
  };
  return <Stack gap="sm">{shifts.data.map(row)}</Stack>;
}

function ShiftDetails({ id }: { id: string }) {
  const { t } = useTranslation();
  const report = useQuery({ queryKey: ['reports', 'shift', id], queryFn: () => reportsApi.shift(id) });
  if (report.isLoading) return <Loader color="teal" />;
  if (!report.data) return <Text c="#55625b">{t('app.empty')}</Text>;
  const { shift, summary } = report.data;

  return (
    <Stack gap="md">
      <RevenueSummaryCards summary={summary} />
      <Group align="flex-start" gap="xl">
        <Lines title={t('admin.reportPayments')} lines={paymentLines(report.data, t)} />
        <Lines title={t('report.drawer')} lines={drawerLines(report.data, t)} />
      </Group>
      {shift.closeNote && <Text>{shift.closeNote}</Text>}
      {shift.fiscalZReportNumber ? (
        <Text c="#1f6f5b">{t('cashier.zReportDone', { number: shift.fiscalZReportNumber })}</Text>
      ) : shift.fiscalError ? (
        <Alert color="red">
          {t('cashier.zReportFailed')}: {shift.fiscalError}
        </Alert>
      ) : null}
    </Stack>
  );
}

type Line = [label: string, value: string];
type Translate = ReturnType<typeof useTranslation>['t'];

function paymentLines(report: ShiftReport, t: Translate): Line[] {
  const methods = [...new Set([...Object.keys(report.byMethod), ...Object.keys(report.refundsByMethod)])];
  return methods.map((method) => {
    const taken = report.byMethod[method];
    const back = report.refundsByMethod[method]?.amountTiyns ?? 0;
    return [
      t(`payment.${method}`, { defaultValue: method }),
      `${formatMoney(taken?.amountTiyns)}${back ? ` − ${formatMoney(back)}` : ''}`,
    ];
  });
}

function drawerLines({ drawer, actualCashTiyns }: ShiftReport, t: Translate): Line[] {
  const signed: Array<[string, number]> = [
    ['cashier.openingCash', drawer.openingTiyns],
    ['cashier.cashSales', drawer.salesCashTiyns],
    ['cashier.cashRefunds', -drawer.refundsCashTiyns],
    ['cashier.cashIn', drawer.cashInTiyns],
    ['cashier.cashOut', -drawer.cashOutTiyns],
    ['cashier.expected', drawer.expectedTiyns],
  ];
  const lines = signed
    .filter(([key, amount]) => amount !== 0 || key === 'cashier.expected')
    .map(([key, amount]): Line => [
      t(key),
      `${amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount))}`,
    ]);
  if (actualCashTiyns !== undefined && actualCashTiyns !== null) {
    lines.push([t('cashier.closingCash'), formatMoney(actualCashTiyns)]);
  }
  return lines;
}

function Lines({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <div style={{ flex: '1 1 240px' }}>
      <Text fw={700} mb={4}>
        {title}
      </Text>
      {lines.map(([label, value]) => (
        <Group key={label} justify="space-between" gap="md">
          <Text c="#55625b">{label}</Text>
          <Text>{value}</Text>
        </Group>
      ))}
    </div>
  );
}
