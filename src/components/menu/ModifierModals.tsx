import { Button, Modal, NumberInput, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Modifier, ModifierGroup } from '../../types';
import { tengeToTiyns, tiynsToTenge } from '../../utils/money';
import { useMenuChange } from './useMenuChange';

interface GroupProps {
  group: ModifierGroup | null;
  onClose: () => void;
}

export function ModifierGroupModal({ group, onClose }: GroupProps) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: {
      name: group?.name ?? '',
      minSelect: group?.minSelect ?? 0,
      maxSelect: group?.maxSelect ?? 1,
    },
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      maxSelect: (v, all) =>
        Number(v) >= Math.max(1, Number(all.minSelect)) ? null : t('menu.maxBelowMin'),
    },
  });
  const save = useMenuChange((values: typeof form.values) => {
    const minSelect = Number(values.minSelect) || 0;
    const body = {
      name: values.name.trim(),
      minSelect,
      maxSelect: Number(values.maxSelect),
      required: minSelect > 0,
    };
    return group ? menuApi.updateModifierGroup(group._id, body) : menuApi.createModifierGroup(body);
  }, onClose);

  return (
    <Modal opened onClose={onClose} title={t(group ? 'app.edit' : 'menu.addGroup')}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack>
          <TextInput label={t('app.title')} {...form.getInputProps('name')} />
          <NumberInput
            label={t('menu.minSelect')}
            min={0}
            allowDecimal={false}
            {...form.getInputProps('minSelect')}
          />
          <NumberInput
            label={t('menu.maxSelect')}
            min={1}
            allowDecimal={false}
            {...form.getInputProps('maxSelect')}
          />
          <Text size="sm" c="#55625b">
            {t('menu.minHint')}
          </Text>
          <Button type="submit" loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}

interface ModifierProps {
  modifier: Modifier | null;
  groupId: string;
  onClose: () => void;
}

export function ModifierModal({ modifier, groupId, onClose }: ModifierProps) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: {
      name: modifier?.name ?? '',
      price: (modifier ? tiynsToTenge(modifier.priceTiyns) : 0) as number | string,
    },
    validate: { name: (v) => (v.trim() ? null : t('auth.required')) },
  });
  const save = useMenuChange((values: typeof form.values) => {
    const body = { name: values.name.trim(), priceTiyns: tengeToTiyns(Number(values.price) || 0) };
    return modifier
      ? menuApi.updateModifier(modifier._id, body)
      : menuApi.createModifier({ ...body, groupId });
  }, onClose);

  return (
    <Modal opened onClose={onClose} title={t(modifier ? 'app.edit' : 'menu.addModifier')}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack>
          <TextInput label={t('app.title')} {...form.getInputProps('name')} />
          <NumberInput
            label={t('menu.modifierPrice')}
            min={0}
            allowDecimal={false}
            suffix=" ₸"
            {...form.getInputProps('price')}
          />
          <Button type="submit" loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
