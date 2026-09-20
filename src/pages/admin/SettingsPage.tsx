import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Checkbox,
  NumberInput,
  PasswordInput,
  Radio,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { restaurantsApi } from '../../api/endpoints';
import { setAppLanguage } from '../../i18n';
import { useAuthStore } from '../../stores/authStore';
import { AdminPageFrame } from '../../components/AdminPageFrame';

type FormValues = {
  name: string;
  address: string;
  timezone: string;
  serviceChargePercent: number;
  fiscalMode: string;
  fiscalApiUrl: string;
  fiscalLogin: string;
  fiscalPassword: string;
  fiscalCashbox: string;
  fiscalApiKey: string;
  fiscalVatEnabled: boolean;
  fiscalTaxPercent: number;
  fiscalZReportPath: string;
  fiscalXReportPath: string;
  fiscalMoneyOperationPath: string;
};

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const restaurantId = useAuthStore((s) => s.restaurantId || s.user?.restaurantId || null);

  const restaurantsQuery = useQuery({
    queryKey: ['restaurants'],
    queryFn: restaurantsApi.list,
  });

  const restaurant =
    restaurantsQuery.data?.find((r) => r._id === restaurantId) || restaurantsQuery.data?.[0];

  const form = useForm<FormValues>({
    initialValues: {
      name: '',
      address: '',
      timezone: 'Asia/Almaty',
      serviceChargePercent: 10,
      fiscalMode: 'mock',
      fiscalApiUrl: '',
      fiscalLogin: '',
      fiscalPassword: '',
      fiscalCashbox: '',
      fiscalApiKey: '',
      fiscalVatEnabled: false,
      fiscalTaxPercent: 12,
      fiscalZReportPath: '',
      fiscalXReportPath: '',
      fiscalMoneyOperationPath: '',
    },
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      serviceChargePercent: (v) => (v >= 0 && v <= 100 ? null : t('auth.required')),
    },
  });

  useEffect(() => {
    if (!restaurant) return;
    form.setValues({
      name: restaurant.name || '',
      address: restaurant.address || '',
      timezone: restaurant.timezone || 'Asia/Almaty',
      serviceChargePercent: restaurant.serviceChargePercent ?? 10,
      fiscalMode: restaurant.fiscal?.mode || 'mock',
      fiscalApiUrl: restaurant.fiscal?.apiUrl || '',
      fiscalLogin: restaurant.fiscal?.login || '',
      // Secrets are never sent back by the API; an empty field means "keep it".
      fiscalPassword: '',
      fiscalCashbox: restaurant.fiscal?.cashboxUniqueNumber || '',
      fiscalApiKey: '',
      fiscalVatEnabled: Boolean(restaurant.fiscal?.vatEnabled),
      fiscalTaxPercent: restaurant.fiscal?.taxPercent ?? 12,
      fiscalZReportPath: restaurant.fiscal?.zReportPath || '',
      fiscalXReportPath: restaurant.fiscal?.xReportPath || '',
      fiscalMoneyOperationPath: restaurant.fiscal?.moneyOperationPath || '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant?._id, restaurant?.fiscal?.mode]);

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) => {
      if (!restaurant?._id) throw new Error('no restaurant');
      return restaurantsApi.update(restaurant._id, {
        name: values.name.trim(),
        address: values.address.trim() || undefined,
        timezone: values.timezone.trim() || 'Asia/Almaty',
        serviceChargePercent: Math.trunc(values.serviceChargePercent),
        fiscal: {
          mode: values.fiscalMode,
          apiUrl: values.fiscalApiUrl.trim(),
          login: values.fiscalLogin.trim(),
          // Sent only when the operator typed a new one.
          ...(values.fiscalPassword ? { password: values.fiscalPassword } : {}),
          ...(values.fiscalApiKey.trim() ? { apiKey: values.fiscalApiKey.trim() } : {}),
          cashboxUniqueNumber: values.fiscalCashbox.trim(),
          vatEnabled: values.fiscalVatEnabled,
          taxPercent: Math.trunc(values.fiscalTaxPercent),
          zReportPath: values.fiscalZReportPath.trim(),
          xReportPath: values.fiscalXReportPath.trim(),
          moneyOperationPath: values.fiscalMoneyOperationPath.trim(),
        },
      });
    },
    onSuccess: async () => {
      notifications.show({ color: 'teal', message: t('app.success') });
      await qc.invalidateQueries({ queryKey: ['restaurants'] });
    },
    onError: () => notifications.show({ color: 'red', message: t('app.error') }),
  });

  return (
    <AdminPageFrame title={t('admin.settings')}>
      <Stack gap="lg" maw={640}>
        <Stack gap="xs">
          <Text fw={600}>{t('hub.configSection')}</Text>
          <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
            {[
              { path: '/admin/menu', label: t('admin.menu') },
              { path: '/admin/halls', label: t('admin.halls') },
              { path: '/admin/stock', label: t('hub.expStock') },
              { path: '/admin/printers', label: t('admin.printers') },
              { path: '/admin/roles', label: t('admin.roles') },
              { path: '/admin/discounts', label: t('admin.discounts') },
            ].map((item) => (
              <Button key={item.path} variant="light" color="teal" onClick={() => navigate(item.path)}>
                {item.label}
              </Button>
            ))}
          </SimpleGrid>
        </Stack>

        <Stack gap="xs">
          <Text fw={600}>{t('admin.languageHint')}</Text>
          <Radio.Group value={i18n.language} onChange={(v) => setAppLanguage(v)}>
            <Stack gap="xs">
              <Radio value="ru" label="Русский" />
              <Radio value="kk" label="Қазақша" />
              <Radio value="en" label="English" />
            </Stack>
          </Radio.Group>
        </Stack>

        <form onSubmit={form.onSubmit((v) => saveMutation.mutate(v))}>
          <Stack gap="sm">
            <Text fw={600}>{t('admin.restaurantSettings')}</Text>
            <TextInput label={t('admin.cafeName')} {...form.getInputProps('name')} />
            <TextInput label={t('admin.address')} {...form.getInputProps('address')} />
            <TextInput label={t('admin.timezone')} {...form.getInputProps('timezone')} />
            <NumberInput
              label={t('admin.servicePercent')}
              min={0}
              max={100}
              suffix=" %"
              {...form.getInputProps('serviceChargePercent')}
            />

            <Text fw={600} mt="sm">
              {t('admin.fiscalTitle')}
            </Text>
            <Text size="sm" c="dimmed">
              {t('admin.fiscalHint')}
            </Text>
            <Select
              label={t('admin.fiscalMode')}
              data={[
                { value: 'off', label: 'off' },
                { value: 'mock', label: 'mock' },
                { value: 'webkassa', label: 'webkassa' },
              ]}
              {...form.getInputProps('fiscalMode')}
            />
            <TextInput label={t('admin.fiscalApiUrl')} placeholder="https://devwkassa.webkassa.kz/api" {...form.getInputProps('fiscalApiUrl')} />
            <TextInput label={t('admin.fiscalLogin')} {...form.getInputProps('fiscalLogin')} />
            <PasswordInput
              label={t('admin.fiscalPassword')}
              placeholder={
                restaurant?.fiscal?.hasPassword ? t('admin.fiscalSecretSet') : undefined
              }
              description={t('admin.fiscalSecretHint')}
              {...form.getInputProps('fiscalPassword')}
            />
            <TextInput label={t('admin.fiscalCashbox')} {...form.getInputProps('fiscalCashbox')} />
            <PasswordInput
              label={t('admin.fiscalApiKey')}
              placeholder={
                restaurant?.fiscal?.hasApiKey ? t('admin.fiscalSecretSet') : undefined
              }
              description={t('admin.fiscalSecretHint')}
              {...form.getInputProps('fiscalApiKey')}
            />

            <Checkbox
              label={t('admin.fiscalVat')}
              {...form.getInputProps('fiscalVatEnabled', { type: 'checkbox' })}
            />
            {form.values.fiscalVatEnabled && (
              <NumberInput
                label={t('admin.fiscalTaxPercent')}
                min={0}
                max={100}
                {...form.getInputProps('fiscalTaxPercent')}
              />
            )}

            {/* Cabinets are issued against different Webkassa API generations,
                so the paths are overridable without a code change. */}
            {form.values.fiscalMode === 'webkassa' && (
              <>
                <TextInput
                  label="Z-report path"
                  placeholder="/ZReport"
                  {...form.getInputProps('fiscalZReportPath')}
                />
                <TextInput
                  label="X-report path"
                  placeholder="/XReport"
                  {...form.getInputProps('fiscalXReportPath')}
                />
                <TextInput
                  label="Money operation path"
                  placeholder="/MoneyOperation"
                  {...form.getInputProps('fiscalMoneyOperationPath')}
                />
                {restaurant?.fiscal?.cashboxRegistrationNumber ? (
                  <Text size="sm" c="dimmed">
                    РНМ ККМ: {restaurant.fiscal.cashboxRegistrationNumber}
                    {restaurant.fiscal.ofdName ? ` · ${restaurant.fiscal.ofdName}` : ''}
                  </Text>
                ) : null}
              </>
            )}

            <Button type="submit" loading={saveMutation.isPending} disabled={!restaurant}>
              {t('app.save')}
            </Button>
          </Stack>
        </form>
      </Stack>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default SettingsPage;
