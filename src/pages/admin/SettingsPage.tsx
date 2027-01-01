import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Collapse,
  Loader,
  NumberInput,
  PasswordInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useDisclosure } from '@mantine/hooks';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { restaurantsApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { LanguageSwitch } from '../../components/ProfileControls';
import { useRestaurant } from '../../hooks/useRestaurant';
import type { FiscalConfig, HousePolicy, Restaurant } from '../../types';
import { showDone, showError } from '../../utils/adminNotice';
import { DEFAULT_POLICY } from '../../utils/roles';

type Fields = {
  name: string;
  address: string;
  timezone: string;
  serviceChargePercent: number;
  policy: HousePolicy;
  fiscal: Required<
    Pick<
      FiscalConfig,
      | 'mode'
      | 'apiUrl'
      | 'login'
      | 'password'
      | 'cashboxUniqueNumber'
      | 'apiKey'
      | 'vatEnabled'
      | 'taxPercent'
      | 'prepaymentReceipt'
      | 'checkPath'
      | 'zReportPath'
      | 'xReportPath'
      | 'moneyOperationPath'
    >
  >;
};

/** Общая ставка НДС с 2026 года. */
const VAT_PERCENT = 16;
const WHO_MAY_EDIT = ['SENIOR_WAITER', 'MANAGER', 'OWNER'];
const KAZAKHSTAN_ZONES = [
  'Asia/Almaty',
  'Asia/Qyzylorda',
  'Asia/Qostanay',
  'Asia/Aqtobe',
  'Asia/Aqtau',
  'Asia/Atyrau',
  'Asia/Oral',
];

/** The cafe's own zone stays on the list even when it is somewhere else. */
function zoneOptions(current?: string): string[] {
  return current && !KAZAKHSTAN_ZONES.includes(current)
    ? [...KAZAKHSTAN_ZONES, current]
    : KAZAKHSTAN_ZONES;
}

function fieldsOf(restaurant?: Restaurant): Fields {
  const fiscal = restaurant?.fiscal;
  return {
    name: restaurant?.name ?? '',
    address: restaurant?.address ?? '',
    timezone: restaurant?.timezone ?? 'Asia/Almaty',
    serviceChargePercent: restaurant?.serviceChargePercent ?? 10,
    policy: restaurant?.policy ?? DEFAULT_POLICY,
    fiscal: {
      mode: fiscal?.mode ?? 'mock',
      apiUrl: fiscal?.apiUrl ?? '',
      login: fiscal?.login ?? '',
      // Secrets are never sent back by the API; an empty field means "keep it".
      password: '',
      apiKey: '',
      cashboxUniqueNumber: fiscal?.cashboxUniqueNumber ?? '',
      vatEnabled: fiscal?.vatEnabled ?? false,
      taxPercent: fiscal?.taxPercent ?? VAT_PERCENT,
      prepaymentReceipt: fiscal?.prepaymentReceipt ?? 'WITH_FINAL',
      checkPath: fiscal?.checkPath ?? '',
      zReportPath: fiscal?.zReportPath ?? '',
      xReportPath: fiscal?.xReportPath ?? '',
      moneyOperationPath: fiscal?.moneyOperationPath ?? '',
    },
  };
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card withBorder radius="md" bg="#faf7f1" padding="md">
      <Stack gap="sm">
        <div>
          <Title order={4}>{title}</Title>
          {hint && (
            <Text size="sm" c="#55625b">
              {hint}
            </Text>
          )}
        </div>
        {children}
      </Stack>
    </Card>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const restaurant = useRestaurant();
  const [pathsOpen, paths] = useDisclosure(false);

  const percent = (v: number) => (v >= 0 && v <= 100 ? null : t('settings.percentWrong'));
  const form = useForm<Fields>({
    initialValues: fieldsOf(restaurant),
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      serviceChargePercent: percent,
      fiscal: {
        taxPercent: percent,
        apiUrl: (v, all) => (all.fiscal.mode === 'webkassa' && !v ? t('auth.required') : null),
      },
    },
  });

  // Fresh data replaces the form only while nothing has been typed into it.
  useEffect(() => {
    if (!restaurant || form.isDirty()) return;
    form.setValues(fieldsOf(restaurant));
    form.resetDirty(fieldsOf(restaurant));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant]);

  const save = useMutation({
    mutationFn: ({ fiscal, policy, ...cafe }: Fields) => {
      const { password, apiKey, ...openFiscal } = fiscal;
      return restaurantsApi.update(restaurant!._id, {
        name: cafe.name.trim(),
        address: cafe.address.trim(),
        timezone: cafe.timezone,
        serviceChargePercent: Math.trunc(cafe.serviceChargePercent),
        policy,
        fiscal: {
          ...openFiscal,
          ...(password ? { password } : {}),
          ...(apiKey ? { apiKey: apiKey.trim() } : {}),
        },
      });
    },
    onSuccess: (saved) => {
      showDone(t('settings.saved'));
      form.setValues(fieldsOf(saved));
      form.resetDirty(fieldsOf(saved));
    },
    onError: showError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['restaurants'] }),
  });

  if (!restaurant) {
    return (
      <AdminPageFrame title={t('admin.settings')}>
        <Loader color="teal" />
      </AdminPageFrame>
    );
  }

  const roleName = (role: string) => t(`roles.${role}`);
  const secretHint = (stored?: boolean) =>
    stored ? t('settings.secretStored') : t('settings.secretEmpty');
  const { mode, vatEnabled } = form.values.fiscal;

  return (
    <AdminPageFrame title={t('admin.settings')}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack gap="md" maw={720}>
          <Section title={t('admin.restaurantSettings')}>
            <TextInput label={t('admin.cafeName')} {...form.getInputProps('name')} />
            <TextInput
              label={t('admin.address')}
              description={t('settings.addressHint')}
              {...form.getInputProps('address')}
            />
            <Select
              label={t('admin.timezone')}
              data={zoneOptions(restaurant.timezone)}
              allowDeselect={false}
              {...form.getInputProps('timezone')}
            />
            <NumberInput
              label={t('admin.servicePercent')}
              description={t('settings.serviceHint')}
              min={0}
              max={100}
              allowDecimal={false}
              suffix=" %"
              {...form.getInputProps('serviceChargePercent')}
            />
          </Section>

          <Section title={t('settings.rules')} hint={t('settings.rulesHint')}>
            <Select
              label={t('settings.billEdit')}
              description={t('settings.billEditHint')}
              data={WHO_MAY_EDIT.map((value) => ({ value, label: roleName(value) }))}
              allowDeselect={false}
              {...form.getInputProps('policy.billEditMinRole')}
            />
            <Text fw={600} size="sm">
              {t('settings.discountLimits')}
            </Text>
            <SimpleGrid cols={{ base: 1, xs: 3 }}>
              {(['SENIOR_WAITER', 'CASHIER', 'MANAGER'] as const).map((role) => (
                <NumberInput
                  key={role}
                  label={roleName(role)}
                  min={0}
                  max={100}
                  allowDecimal={false}
                  suffix=" %"
                  {...form.getInputProps(`policy.discountLimits.${role}`)}
                />
              ))}
            </SimpleGrid>
            <Checkbox
              label={t('settings.roundToTenge')}
              {...form.getInputProps('policy.roundToTenge', { type: 'checkbox' })}
            />
          </Section>

          <Section title={t('admin.fiscalTitle')} hint={t('admin.fiscalHint')}>
            <Select
              label={t('admin.fiscalMode')}
              data={['off', 'mock', 'webkassa'].map((value) => ({
                value,
                label: t(`settings.fiscalMode.${value}`),
              }))}
              allowDeselect={false}
              {...form.getInputProps('fiscal.mode')}
            />
            <Checkbox
              label={t('admin.fiscalVat')}
              description={t('settings.vatHint')}
              {...form.getInputProps('fiscal.vatEnabled', { type: 'checkbox' })}
            />
            {vatEnabled && (
              <NumberInput
                label={t('admin.fiscalTaxPercent')}
                min={0}
                max={100}
                allowDecimal={false}
                {...form.getInputProps('fiscal.taxPercent')}
              />
            )}
            <Select
              label={t('settings.depositReceipt')}
              description={t('settings.depositReceiptHint')}
              data={['WITH_FINAL', 'SEPARATE'].map((value) => ({
                value,
                label: t(`settings.depositMode.${value}`),
              }))}
              allowDeselect={false}
              {...form.getInputProps('fiscal.prepaymentReceipt')}
            />
            {mode === 'webkassa' && (
              <>
                <TextInput
                  label={t('admin.fiscalApiUrl')}
                  placeholder="https://devkkm.webkassa.kz"
                  {...form.getInputProps('fiscal.apiUrl')}
                />
                <TextInput
                  label={t('admin.fiscalLogin')}
                  autoComplete="off"
                  {...form.getInputProps('fiscal.login')}
                />
                <PasswordInput
                  label={t('admin.fiscalPassword')}
                  description={secretHint(restaurant.fiscal?.hasPassword)}
                  autoComplete="new-password"
                  {...form.getInputProps('fiscal.password')}
                />
                <TextInput
                  label={t('admin.fiscalCashbox')}
                  {...form.getInputProps('fiscal.cashboxUniqueNumber')}
                />
                <PasswordInput
                  label={t('admin.fiscalApiKey')}
                  description={secretHint(restaurant.fiscal?.hasApiKey)}
                  autoComplete="new-password"
                  {...form.getInputProps('fiscal.apiKey')}
                />
                {restaurant.fiscal?.cashboxRegistrationNumber && (
                  <Alert color="teal">
                    {t('settings.register', {
                      number: restaurant.fiscal.cashboxRegistrationNumber,
                    })}
                    {restaurant.fiscal.ofdName ? ` · ${restaurant.fiscal.ofdName}` : ''}
                  </Alert>
                )}
                <Button variant="subtle" onClick={paths.toggle} style={{ alignSelf: 'start' }}>
                  {t('settings.paths')}
                </Button>
                <Collapse expanded={pathsOpen}>
                  <Stack gap="sm">
                    {(
                      [
                        ['checkPath', '/api/v4/check'],
                        ['zReportPath', '/api/v4/ZReport'],
                        ['xReportPath', '/api/v4/XReport'],
                        ['moneyOperationPath', '/api/v4/MoneyOperation'],
                      ] as const
                    ).map(([key, usual]) => (
                      <TextInput
                        key={key}
                        label={t(`settings.path.${key}`)}
                        placeholder={usual}
                        {...form.getInputProps(`fiscal.${key}`)}
                      />
                    ))}
                  </Stack>
                </Collapse>
              </>
            )}
          </Section>

          <Section title={t('app.language')}>
            <LanguageSwitch />
          </Section>

          <Button
            type="submit"
           
            loading={save.isPending}
            disabled={!form.isDirty()}
            className="sticky-save"
          >
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default SettingsPage;
