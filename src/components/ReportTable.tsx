import { Card, Loader, Table, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../utils/money';
import type { ReportRow } from '../types';

export interface ReportColumn {
  key: string;
  title: string;
  /** Pull the cell value out of a row; money columns are formatted for you. */
  value: (row: ReportRow) => number | string | undefined;
  money?: boolean;
  numeric?: boolean;
  /** Hidden below ~600px so the table still fits a phone without clipping. */
  secondary?: boolean;
}

/**
 * Shared report table.
 *
 * Always wrapped in a ScrollContainer: the app shell sets `overflow-x: hidden`,
 * so a table wider than the viewport would otherwise be clipped with no way to
 * reach the right-hand columns on a phone.
 */
export function ReportTable({
  rows,
  columns,
  loading,
  totalLabel,
}: {
  rows: ReportRow[];
  columns: ReportColumn[];
  loading?: boolean;
  totalLabel?: string;
}) {
  const { t } = useTranslation();

  const cell = (col: ReportColumn, row: ReportRow) => {
    const raw = col.value(row);
    if (raw === undefined || raw === null || raw === '') return '—';
    return col.money ? formatMoney(Number(raw)) : String(raw);
  };

  const totals = columns.map((col) =>
    col.money || col.numeric
      ? rows.reduce((sum, row) => sum + (Number(col.value(row)) || 0), 0)
      : null,
  );

  return (
    <Card padding={0} radius="md" withBorder bg="#faf7f1">
      <Table.ScrollContainer minWidth={320}>
        <Table striped highlightOnHover stickyHeader>
          <Table.Thead>
            <Table.Tr>
              {columns.map((col) => (
                <Table.Th
                  key={col.key}
                  ta={col.money || col.numeric ? 'right' : undefined}
                  className={col.secondary ? 'report-col-secondary' : undefined}
                >
                  {col.title}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {loading ? (
              <Table.Tr>
                <Table.Td colSpan={columns.length}>
                  <Loader size="sm" color="teal" />
                </Table.Td>
              </Table.Tr>
            ) : rows.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={columns.length}>
                  <Text c="dimmed">{t('app.empty')}</Text>
                </Table.Td>
              </Table.Tr>
            ) : (
              rows.map((row) => (
                <Table.Tr key={row.label}>
                  {columns.map((col) => (
                    <Table.Td
                      key={col.key}
                      ta={col.money || col.numeric ? 'right' : undefined}
                      className={col.secondary ? 'report-col-secondary' : undefined}
                    >
                      {cell(col, row)}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))
            )}
          </Table.Tbody>
          {rows.length > 0 && (
            <Table.Tfoot>
              <Table.Tr>
                {columns.map((col, idx) => (
                  <Table.Th
                    key={col.key}
                    ta={col.money || col.numeric ? 'right' : undefined}
                    className={col.secondary ? 'report-col-secondary' : undefined}
                  >
                    {idx === 0
                      ? totalLabel || t('report.total')
                      : totals[idx] === null
                        ? ''
                        : col.money
                          ? formatMoney(totals[idx] as number)
                          : String(totals[idx])}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Tfoot>
          )}
        </Table>
      </Table.ScrollContainer>
    </Card>
  );
}
