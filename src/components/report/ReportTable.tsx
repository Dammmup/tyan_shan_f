import { Card, Loader, Table, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../../utils/money';

type Value = number | string | null | undefined;

export interface ReportColumn<T> {
  key: string;
  title: string;
  value: (row: T) => Value;
  /** Worked out by the server: an average, for one, is not a sum of averages. */
  total?: Value;
  kind?: 'money' | 'number';
  /** Hidden on a phone, so that the rest fits. */
  secondary?: boolean;
}

interface Props<T> {
  rows: T[];
  columns: Array<ReportColumn<T>>;
  rowKey: (row: T) => string;
  loading?: boolean;
}

/** The one table all reports share. */
export function ReportTable<T>({ rows, columns, rowKey, loading }: Props<T>) {
  const { t } = useTranslation();
  const show = (kind: ReportColumn<T>['kind'], value: Value) => {
    if (value === undefined || value === null || value === '') return '—';
    return kind === 'money' ? formatMoney(Number(value)) : String(value);
  };
  const cell = (col: ReportColumn<T>) => ({
    ta: col.kind ? ('right' as const) : undefined,
    className: col.secondary ? 'report-col-secondary' : undefined,
  });
  const hasTotals = columns.some((c) => c.total !== undefined);

  if (loading) return <Loader color="teal" />;
  if (!rows.length) return <Text c="#55625b">{t('app.empty')}</Text>;
  return (
    <Card padding={0} radius="md" withBorder bg="#faf7f1">
      <Table.ScrollContainer minWidth={320}>
        <Table striped verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              {columns.map((col) => (
                <Table.Th key={col.key} {...cell(col)}>
                  {col.title}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={rowKey(row)}>
                {columns.map((col) => (
                  <Table.Td key={col.key} {...cell(col)}>
                    {show(col.kind, col.value(row))}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
          {hasTotals && (
            <Table.Tfoot>
              <Table.Tr>
                {columns.map((col, index) => (
                  <Table.Th key={col.key} {...cell(col)}>
                    {index === 0 ? t('report.total') : col.total === undefined ? '' : show(col.kind, col.total)}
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
