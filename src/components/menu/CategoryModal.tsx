import { Button, Modal, NumberInput, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Category } from '../../types';
import { useMenuChange } from './useMenuChange';

interface Props {
  /** The category being changed, or the place a new one takes in the list. */
  target: Category | number;
  onClose: () => void;
}

export function CategoryModal({ target, onClose }: Props) {
  const { t } = useTranslation();
  const category = typeof target === 'number' ? null : target;
  const form = useForm({
    initialValues: {
      name: category?.name ?? '',
      sortOrder: category ? (category.sortOrder ?? 0) : (target as number),
    },
    validate: { name: (v) => (v.trim() ? null : t('auth.required')) },
  });
  const save = useMenuChange((values: typeof form.values) => {
    const body = { name: values.name.trim(), sortOrder: Number(values.sortOrder) || 0 };
    return category ? menuApi.updateCategory(category._id, body) : menuApi.createCategory(body);
  }, onClose);

  return (
    <Modal opened onClose={onClose} title={t(category ? 'app.edit' : 'menu.addCategory')}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack>
          <TextInput label={t('app.title')} {...form.getInputProps('name')} />
          <NumberInput
            label={t('admin.sortOrder')}
            min={0}
            allowDecimal={false}
            {...form.getInputProps('sortOrder')}
          />
          <Button type="submit" loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
