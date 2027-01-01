import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Button, Group, Loader, NumberInput, Select, Stack, Text } from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Ingredient } from '../../types';
import { useMenuChange } from '../menu/useMenuChange';

type Line = { ingredientId: string; qty: number | string };

export function RecipesTab() {
  const { t } = useTranslation();
  const [productId, setProductId] = useState<string | null>(null);
  const products = useQuery({ queryKey: ['products', 'all'], queryFn: () => menuApi.products() });
  const ingredients = useQuery({ queryKey: ['menu', 'ingredients'], queryFn: menuApi.ingredients });
  const recipe = useQuery({
    queryKey: ['menu', 'recipe', productId],
    queryFn: () => menuApi.getRecipe(productId!),
    enabled: Boolean(productId),
  });

  return (
    <Stack>
      <Select
        label={t('stock.recipeOf')}
        placeholder={t('waiter.findDish')}
        data={(products.data ?? []).map((p) => ({ value: p._id, label: p.name }))}
        value={productId}
        onChange={setProductId}
        searchable
        limit={50}
        nothingFoundMessage={t('app.empty')}
      />
      {productId && recipe.isFetching && <Loader color="teal" />}
      {productId && recipe.isSuccess && !recipe.isFetching && (
        <RecipeForm
          key={productId}
          productId={productId}
          ingredients={ingredients.data ?? []}
          initial={(recipe.data?.lines ?? []).map((l) => ({
            ingredientId: String(l.ingredientId),
            qty: l.qty,
          }))}
        />
      )}
    </Stack>
  );
}

interface FormProps {
  productId: string;
  ingredients: Ingredient[];
  initial: Line[];
}

function RecipeForm({ productId, ingredients, initial }: FormProps) {
  const { t } = useTranslation();
  const [lines, setLines] = useState<Line[]>(initial);
  const change = (index: number, patch: Partial<Line>) =>
    setLines((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const save = useMenuChange((rows: Line[]) =>
    menuApi.upsertRecipe(
      productId,
      rows.map((l) => ({ ingredientId: l.ingredientId, qty: Number(l.qty) })),
    ),
  );
  const unfinished = lines.some((l) => !l.ingredientId || !(Number(l.qty) > 0));

  if (!ingredients.length) return <Text c="#55625b">{t('stock.noIngredients')}</Text>;
  return (
    <Stack>
      {lines.map((line, index) => {
        const taken = lines.filter((_, i) => i !== index).map((l) => l.ingredientId);
        return (
          <Group key={index} align="flex-end" wrap="nowrap">
            <Select
              style={{ flex: 2, minWidth: 0 }}
              label={index === 0 ? t('stock.ingredient') : undefined}
              aria-label={t('stock.ingredient')}
              data={ingredients
                .filter((i) => !taken.includes(i._id))
                .map((i) => ({ value: i._id, label: i.name }))}
              value={line.ingredientId || null}
              onChange={(v) => change(index, { ingredientId: v ?? '' })}
              searchable
            />
            <NumberInput
              style={{ flex: 1, minWidth: 0 }}
              label={index === 0 ? t('admin.stockPerPortion') : undefined}
              aria-label={t('admin.stockPerPortion')}
              min={0}
              decimalScale={3}
              suffix={` ${ingredients.find((i) => i._id === line.ingredientId)?.unit ?? ''}`}
              value={line.qty}
              onChange={(qty) => change(index, { qty })}
            />
            <ActionIcon
              variant="light"
              color="red"
              aria-label={t('app.delete')}
              onClick={() => setLines((rows) => rows.filter((_, i) => i !== index))}
            >
              <IconTrash size={18} />
            </ActionIcon>
          </Group>
        );
      })}
      {!lines.length && <Text c="#55625b">{t('stock.emptyRecipe')}</Text>}
      <Group>
        <Button
          variant="light"
          leftSection={<IconPlus size={16} />}
          onClick={() => setLines((rows) => [...rows, { ingredientId: '', qty: '' }])}
        >
          {t('stock.addLine')}
        </Button>
        <Button
          disabled={unfinished}
          loading={save.isPending}
          onClick={() => save.mutate(lines)}
        >
          {t('app.save')}
        </Button>
      </Group>
    </Stack>
  );
}
