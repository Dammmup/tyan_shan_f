import { Badge, Button, Group, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const LOW = 3;

interface Props {
  name: string;
  unit?: string;
  stockQty: number;
  note?: string;
  onAdjust: () => void;
  children?: ReactNode;
}

export function StockRow({ name, unit, stockQty, note, onAdjust, children }: Props) {
  const { t } = useTranslation();
  return (
    <Group justify="space-between" wrap="nowrap" className="stock-row">
      <div style={{ minWidth: 0 }}>
        <Text fw={600}>{name}</Text>
        <Group gap={8}>
          <Text c={stockQty <= LOW ? '#a52a2a' : '#55625b'}>
            {t('stock.left', { qty: stockQty })}
            {unit ? ` ${unit}` : ''}
          </Text>
          {note && (
            <Badge color="orange" variant="light">
              {note}
            </Badge>
          )}
        </Group>
      </div>
      <Group gap={8} wrap="nowrap">
        <Button variant="light" onClick={onAdjust}>
          {t('admin.stockAdjust')}
        </Button>
        {children}
      </Group>
    </Group>
  );
}
