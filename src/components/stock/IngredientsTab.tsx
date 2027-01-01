import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Button, Group, Loader, NumberInput, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import { confirmDelete } from '../../utils/adminNotice';
import { useMenuChange } from '../menu/useMenuChange';
import { AdjustStockModal, type StockTarget } from './AdjustStockModal';
import { StockRow } from './StockRow';

export function IngredientsTab() {
  const { t } = useTranslation();
  const [target, setTarget] = useState<StockTarget | null>(null);
  const ingredients = useQuery({ queryKey: ['menu', 'ingredients'], queryFn: menuApi.ingredients });
  const form = useForm({
    initialValues: { name: '', unit: t('stock.kg'), stockQty: 0 as number | string },
    validate: { name: (v) => (v.trim() ? null : t('auth.required')) },
  });
  const create = useMenuChange(
    (v: typeof form.values) =>
      menuApi.createIngredient({
        name: v.name.trim(),
        unit: v.unit.trim() || undefined,
        stockQty: Number(v.stockQty) || 0,
      }),
    () => form.reset(),
  );
  const remove = useMenuChange((id: string) => menuApi.removeIngredient(id));

  return (
    <Stack>
      <form onSubmit={form.onSubmit((values) => create.mutate(values))}>
        <Group align="flex-start">
          <TextInput
            style={{ flex: '2 1 200px' }}
            label={t('stock.ingredient')}
            {...form.getInputProps('name')}
          />
          <TextInput
            style={{ flex: '1 1 90px' }}
            label={t('admin.stockUnit')}
            {...form.getInputProps('unit')}
          />
          <NumberInput
            style={{ flex: '1 1 110px' }}
            label={t('admin.stockQty')}
            min={0}
            decimalScale={3}
            {...form.getInputProps('stockQty')}
          />
          <Button type="submit" mt={26} loading={create.isPending}>
            {t('app.create')}
          </Button>
        </Group>
      </form>
      {ingredients.isLoading && <Loader color="teal" />}
      {ingredients.data?.length === 0 && <Text c="#55625b">{t('app.empty')}</Text>}
      {(ingredients.data ?? []).map((i) => (
        <StockRow
          key={i._id}
          name={i.name}
          unit={i.unit}
          stockQty={i.stockQty}
          onAdjust={() =>
            setTarget({
              name: i.name,
              unit: i.unit,
              stockQty: i.stockQty,
              change: (body) => menuApi.adjustIngredientStock(i._id, body),
            })
          }
        >
          <ActionIcon
            variant="light"
            color="red"
            aria-label={`${t('app.delete')}: ${i.name}`}
            onClick={() =>
              confirmDelete(t('stock.removeIngredient'), i.name, () => remove.mutate(i._id))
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
