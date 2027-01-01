import { useState } from 'react';
import { Button, Modal, NumberInput, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useMenuChange } from '../menu/useMenuChange';

export interface StockTarget {
  name: string;
  unit?: string;
  stockQty: number;
  /** Dishes are counted by the piece, ingredients by weight as well. */
  whole?: boolean;
  /** What the window opens on: goods coming in unless told otherwise. */
  start?: 'in' | 'count';
  change: (body: { delta: number; reason?: string }) => Promise<unknown>;
}

type Kind = 'in' | 'out' | 'count';

/** Nobody thinks in deltas: it came in, it was written off, or it was counted. */
export function AdjustStockModal({ target, onClose }: { target: StockTarget; onClose: () => void }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind>(target.start ?? 'in');
  const [qty, setQty] = useState<number | string>('');
  const [reason, setReason] = useState('');
  const save = useMenuChange(target.change, onClose);

  const amount = Number(qty) || 0;
  const delta = { in: amount, out: -amount, count: amount - target.stockQty }[kind];
  const after = Math.round((target.stockQty + delta) * 1000) / 1000;
  const ready = qty !== '' && delta !== 0 && after >= 0;

  return (
    <Modal opened onClose={onClose} title={target.name}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) {
            save.mutate({
              delta: Math.round(delta * 1000) / 1000,
              reason: reason.trim() || t(`stock.kind.${kind}`),
            });
          }
        }}
      >
        <Stack>
          <SegmentedControl
            fullWidth
            value={kind}
            onChange={(v) => setKind(v as Kind)}
            data={(['in', 'out', 'count'] as const).map((value) => ({
              value,
              label: t(`stock.kind.${value}`),
            }))}
          />
          <NumberInput
            label={t(kind === 'count' ? 'stock.counted' : 'admin.stockQty')}
            min={0}
            decimalScale={target.whole ? 0 : 3}
            suffix={target.unit ? ` ${target.unit}` : undefined}
            value={qty}
            onChange={setQty}
            data-autofocus
          />
          <TextInput
            label={t('admin.stockReason')}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
          />
          <Text>
            {t('stock.change', { before: target.stockQty, after: Math.max(0, after) })}
          </Text>
          {after < 0 && <Text c="#a52a2a">{t('stock.notEnough')}</Text>}
          <Button type="submit" disabled={!ready} loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
