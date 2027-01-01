import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { discountsApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import type { Discount, DiscountType } from '../../types';
import { showDone, showError } from '../../utils/adminNotice';
import { formatMoney, tengeToTiyns, tiynsToTenge } from '../../utils/money';

type Fields = {
  name: string;
  type: DiscountType;
  value: number | string;
  maxPercentAllowed: number | string;
  isActive: boolean;
};

const EMPTY: Fields = {
  name: '',
  type: 'PERCENT',
  value: 10,
  maxPercentAllowed: 30,
  isActive: true,
};

export function DiscountsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Discount | 'new' | null>(null);
  const discounts = useQuery({ queryKey: ['discounts'], queryFn: discountsApi.list });

  const form = useForm<Fields>({
    initialValues: EMPTY,
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      value: (v, all) => {
        if (!(Number(v) > 0)) return t('auth.required');
        return all.type === 'PERCENT' && Number(v) > 100 ? t('settings.percentWrong') : null;
      },
    },
  });
  const fixed = form.values.type === 'FIXED';

  const openForm = (discount: Discount | 'new') => {
    form.setValues(
      discount === 'new'
        ? EMPTY
        : {
            name: discount.name,
            type: discount.type,
            value: discount.type === 'FIXED' ? tiynsToTenge(discount.value) : discount.value,
            maxPercentAllowed: discount.maxPercentAllowed ?? 100,
            isActive: discount.isActive !== false,
          },
    );
    form.clearErrors();
    setEditing(discount);
  };

  const save = useMutation({
    mutationFn: (values: Fields) => {
      const isFixed = values.type === 'FIXED';
      const body = {
        name: values.name.trim(),
        type: values.type,
        value: isFixed ? tengeToTiyns(Number(values.value)) : Math.trunc(Number(values.value)),
        // A share of the bill is its own limit; only a sum needs one.
        maxPercentAllowed: isFixed ? Math.trunc(Number(values.maxPercentAllowed) || 0) : 100,
        isActive: values.isActive,
      };
      return editing && editing !== 'new'
        ? discountsApi.update(editing._id, body)
        : discountsApi.create(body);
    },
    onSuccess: () => {
      showDone();
      setEditing(null);
    },
    onError: showError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['discounts'] }),
  });

  return (
    <AdminPageFrame
      title={t('admin.discounts')}
      hint={t('discounts.hint')}
      actions={
        <Button leftSection={<IconPlus size={16} />} onClick={() => openForm('new')}>
          {t('app.create')}
        </Button>
      }
    >
      {discounts.isLoading && <Loader color="teal" />}
      {discounts.data?.length === 0 && <Text c="#55625b">{t('app.empty')}</Text>}
      {(discounts.data ?? []).map((discount) => (
        <Card key={discount._id} withBorder radius="md" bg="#faf7f1" padding="md">
          <Group justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text fw={700}>{discount.name}</Text>
              <Text>
                {discount.type === 'PERCENT'
                  ? `${discount.value} %`
                  : `${formatMoney(discount.value)} · ${t('discounts.upTo', {
                      percent: discount.maxPercentAllowed ?? 100,
                    })}`}
              </Text>
            </div>
            <Group gap="sm" wrap="nowrap">
              {discount.isActive === false && (
                <Badge color="gray" variant="light">
                  {t('app.off')}
                </Badge>
              )}
              <Button variant="light" onClick={() => openForm(discount)}>
                {t('app.edit')}
              </Button>
            </Group>
          </Group>
        </Card>
      ))}

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={t(editing === 'new' ? 'app.create' : 'app.edit')}
      >
        <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
          <Stack>
            <TextInput label={t('app.title')} {...form.getInputProps('name')} />
            <SegmentedControl
              fullWidth
              data={[
                { value: 'PERCENT', label: t('discounts.percent') },
                { value: 'FIXED', label: t('discounts.sum') },
              ]}
              {...form.getInputProps('type')}
            />
            <NumberInput
              label={t(fixed ? 'discounts.sum' : 'discounts.percent')}
              min={0}
              allowDecimal={false}
              suffix={fixed ? ' ₸' : ' %'}
              {...form.getInputProps('value')}
            />
            {fixed && (
              <NumberInput
                label={t('discounts.maxPercent')}
                min={1}
                max={100}
                allowDecimal={false}
                suffix=" %"
                {...form.getInputProps('maxPercentAllowed')}
              />
            )}
            <Switch
              label={t('discounts.active')}
              {...form.getInputProps('isActive', { type: 'checkbox' })}
            />
            <Button type="submit" loading={save.isPending}>
              {t('app.save')}
            </Button>
          </Stack>
        </form>
      </Modal>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default DiscountsPage;
