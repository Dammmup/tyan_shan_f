import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ActionIcon,
  Button,
  Group,
  Loader,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconEdit, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { menuApi } from '../../api/endpoints';
import type { Category, Product, ProductAvailability } from '../../types';
import { confirmDelete } from '../../utils/adminNotice';
import { centerLabel } from '../../utils/centers';
import { formatMoney } from '../../utils/money';
import { CategoryModal } from './CategoryModal';
import { ProductModal } from './ProductModal';
import { SideList } from './SideList';
import { useMenuChange } from './useMenuChange';

const AVAILABILITY: ProductAvailability[] = ['AVAILABLE', 'STOPPED', 'HIDDEN'];

export function ProductsTab() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter') as ProductAvailability | null;
  const [picked, setPicked] = useState<string>();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | number | null>(null);
  const [dish, setDish] = useState<Product | 'new' | null>(null);

  const categories = useQuery({ queryKey: ['categories'], queryFn: menuApi.categories });
  const groups = useQuery({ queryKey: ['modifier-groups'], queryFn: menuApi.modifierGroups });
  const products = useQuery({ queryKey: ['products', 'all'], queryFn: () => menuApi.products() });
  const activeCategory = picked ?? categories.data?.[0]?._id ?? '';
  const needle = search.trim().toLocaleLowerCase();

  /** Searching and the stop list look through the whole menu. */
  const everywhere = Boolean(filter || needle);
  const rows = useMemo(
    () =>
      (products.data ?? []).filter((p) => {
        if (filter && p.availability !== filter) return false;
        if (needle) return p.name.toLocaleLowerCase().includes(needle);
        return Boolean(filter) || p.categoryId === activeCategory;
      }),
    [products.data, filter, needle, activeCategory],
  );

  const setAvailability = useMenuChange(
    ({ id, value }: { id: string; value: ProductAvailability }) => menuApi.setStopList(id, value),
  );
  const removeDish = useMenuChange((id: string) => menuApi.removeProduct(id));
  const removeCategory = useMenuChange(
    (id: string) => menuApi.removeCategory(id),
    () => setPicked(undefined),
  );

  return (
    <Stack>
      <Group justify="space-between">
        <Group>
          <TextInput
            aria-label={t('waiter.findDish')}
            placeholder={t('waiter.findDish')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          <SegmentedControl
            value={filter ?? ''}
            onChange={(v) => setParams(v ? { filter: v } : {}, { replace: true })}
            data={[
              { value: '', label: t('app.all') },
              { value: 'STOPPED', label: t('admin.stopList') },
              { value: 'HIDDEN', label: t('menu.hidden') },
            ]}
          />
        </Group>
        <Group>
          <Button
            variant="light"
            leftSection={<IconPlus size={16} />}
            onClick={() => setCategory((categories.data?.length ?? 0) + 1)}
          >
            {t('menu.addCategory')}
          </Button>
          <Button
            leftSection={<IconPlus size={16} />}
            disabled={!activeCategory}
            onClick={() => setDish('new')}
          >
            {t('menu.addDish')}
          </Button>
        </Group>
      </Group>

      <Group align="flex-start" wrap="wrap">
        {!everywhere && (
          <SideList
            title={t('admin.categories')}
            entries={categories.data ?? []}
            activeId={activeCategory}
            onPick={setPicked}
            onEdit={setCategory}
            onRemove={(c) =>
              confirmDelete(t('menu.removeCategory'), c.name, () => removeCategory.mutate(c._id))
            }
          />
        )}
        <Paper p="sm" withBorder radius="md" bg="#faf7f1" style={{ flex: '1 1 340px', minWidth: 0 }}>
          {products.isLoading && <Loader color="teal" />}
          {products.isSuccess && !rows.length && <Text c="#55625b">{t('app.empty')}</Text>}
          <Table.ScrollContainer minWidth={320}>
            <Table verticalSpacing="sm">
              <Table.Tbody>
                {rows.map((p) => (
                  <Table.Tr key={p._id}>
                    <Table.Td>
                      <Text fw={600}>{p.name}</Text>
                      <Text size="sm" c="#55625b">
                        {[centerLabel(p.productionCenter), ...(p.modifierGroups ?? []).map((g) => g.name)].join(
                          ' · ',
                        )}
                      </Text>
                    </Table.Td>
                    <Table.Td style={{ whiteSpace: 'nowrap' }}>
                      {formatMoney(p.basePriceTiyns ?? p.priceTiyns)}
                    </Table.Td>
                    <Table.Td>
                      <Select
                        aria-label={`${t('admin.status')}: ${p.name}`}
                        w={170}
                        data={AVAILABILITY.map((value) => ({
                          value,
                          label: t(`availability.${value}`),
                        }))}
                        value={p.availability}
                        allowDeselect={false}
                        onChange={(v) =>
                          v && setAvailability.mutate({ id: p._id, value: v as ProductAvailability })
                        }
                      />
                      {p.availability === 'STOPPED' && p.stoppedBy === 'AUTO' && (
                        <Text size="sm" c="#8a5a00">
                          {t('menu.outOfStock')}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6} justify="flex-end" wrap="nowrap">
                        <ActionIcon
                          variant="light"
                          aria-label={`${t('app.edit')}: ${p.name}`}
                          onClick={() => setDish(p)}
                        >
                          <IconEdit size={18} />
                        </ActionIcon>
                        <ActionIcon
                          variant="light"
                          color="red"
                          aria-label={`${t('app.delete')}: ${p.name}`}
                          onClick={() =>
                            confirmDelete(t('menu.removeDish'), p.name, () =>
                              removeDish.mutate(p._id),
                            )
                          }
                        >
                          <IconTrash size={18} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      </Group>

      {category !== null && <CategoryModal target={category} onClose={() => setCategory(null)} />}
      {dish !== null && (
        <ProductModal
          product={dish === 'new' ? null : dish}
          categoryId={activeCategory}
          categories={categories.data ?? []}
          groups={groups.data ?? []}
          onClose={() => setDish(null)}
        />
      )}
    </Stack>
  );
}
