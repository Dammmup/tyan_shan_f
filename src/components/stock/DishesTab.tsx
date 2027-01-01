import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Loader, Select, Stack, Text } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Product } from '../../types';
import { confirmDelete } from '../../utils/adminNotice';
import { useMenuChange } from '../menu/useMenuChange';
import { AdjustStockModal, type StockTarget } from './AdjustStockModal';
import { StockRow } from './StockRow';

/** Dishes counted by the piece: bottles, cakes, portions made in advance. */
export function DishesTab() {
  const { t } = useTranslation();
  const [target, setTarget] = useState<StockTarget | null>(null);
  const tracked = useQuery({ queryKey: ['menu', 'stock'], queryFn: menuApi.stock });
  const all = useQuery({ queryKey: ['products', 'all'], queryFn: () => menuApi.products() });
  const stopCounting = useMenuChange((id: string) =>
    menuApi.updateProduct(id, { trackStock: false }),
  );
  const open = (p: Product, start: StockTarget['start']) =>
    setTarget({
      name: p.name,
      stockQty: p.stockQty ?? 0,
      whole: true,
      start,
      // The first change also switches the counting on.
      change: (body) => menuApi.adjustStock(p._id, body),
    });

  return (
    <Stack>
      <Select
        label={t('stock.startCounting')}
        placeholder={t('waiter.findDish')}
        data={(all.data ?? [])
          .filter((p) => !p.trackStock)
          .map((p) => ({ value: p._id, label: p.name }))}
        value={null}
        onChange={(id) => {
          const dish = all.data?.find((p) => p._id === id);
          if (dish) open(dish, 'count');
        }}
        searchable
        limit={50}
        nothingFoundMessage={t('app.empty')}
      />
      {tracked.isLoading && <Loader color="teal" />}
      {tracked.data?.length === 0 && <Text c="#55625b">{t('admin.stockEmpty')}</Text>}
      {(tracked.data ?? []).map((p) => (
        <StockRow
          key={p._id}
          name={p.name}
          stockQty={p.stockQty ?? 0}
          note={p.availability === 'AVAILABLE' ? undefined : t(`availability.${p.availability}`)}
          onAdjust={() => open(p, 'in')}
        >
          <ActionIcon
            variant="light"
            color="red"
            aria-label={`${t('stock.stopCounting')}: ${p.name}`}
            onClick={() =>
              confirmDelete(t('stock.stopCounting'), p.name, () =>
                stopCounting.mutate(p._id),
              )
            }
          >
            <IconTrash size={18} />
          </ActionIcon>
        </StockRow>
      ))}
      {target && <AdjustStockModal target={target} onClose={() => setTarget(null)} />}
    </Stack>
  );
}
