import {
  Button,
  Modal,
  MultiSelect,
  NumberInput,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Category, ModifierGroup, Product, ProductionCenter } from '../../types';
import { centerOptions } from '../../utils/centers';
import { tengeToTiyns, tiynsToTenge } from '../../utils/money';
import { useMenuChange } from './useMenuChange';

interface Props {
  product: Product | null;
  /** Where a new dish goes unless another category is picked. */
  categoryId: string;
  categories: Category[];
  groups: ModifierGroup[];
  onClose: () => void;
}

export function ProductModal({ product, categoryId, categories, groups, onClose }: Props) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: {
      name: product?.name ?? '',
      categoryId: product?.categoryId ?? categoryId,
      price: (product
        ? tiynsToTenge(product.basePriceTiyns ?? product.priceTiyns)
        : '') as number | string,
      productionCenter: (product?.productionCenter ?? 'KITCHEN') as ProductionCenter,
      description: product?.description ?? '',
      modifierGroupIds: product?.modifierGroupIds ?? product?.modifierGroups?.map((g) => g._id) ?? [],
    },
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      categoryId: (v) => (v ? null : t('auth.required')),
      // An empty field is a forgotten price, not a free dish.
      price: (v) => (v !== '' && Number(v) >= 0 ? null : t('auth.required')),
    },
  });
  const save = useMenuChange((values: typeof form.values) => {
    const { price, name, description, ...rest } = values;
    const body = {
      ...rest,
      name: name.trim(),
      description: description.trim(),
      basePriceTiyns: tengeToTiyns(Number(price)),
    };
    return product ? menuApi.updateProduct(product._id, body) : menuApi.createProduct(body);
  }, onClose);

  return (
    <Modal opened onClose={onClose} title={t(product ? 'app.edit' : 'menu.addDish')}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack>
          <TextInput label={t('app.title')} {...form.getInputProps('name')} />
          <NumberInput
            label={t('menu.price')}
            min={0}
            allowDecimal={false}
            suffix=" ₸"
            thousandSeparator=" "
            {...form.getInputProps('price')}
          />
          <Select
            label={t('menu.category')}
            data={categories.map((c) => ({ value: c._id, label: c.name }))}
            searchable
            allowDeselect={false}
            {...form.getInputProps('categoryId')}
          />
          <Select
            label={t('menu.center')}
            description={t('menu.centerHint')}
            data={centerOptions()}
            allowDeselect={false}
            {...form.getInputProps('productionCenter')}
          />
          <MultiSelect
            label={t('admin.modifierGroups')}
            data={groups.map((g) => ({ value: g._id, label: g.name }))}
            {...form.getInputProps('modifierGroupIds')}
          />
          <Textarea
            label={t('admin.description')}
            autosize
            minRows={2}
            {...form.getInputProps('description')}
          />
          <Button type="submit" loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
