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
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { printersApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { SecretModal, type Secret } from '../../components/SecretModal';
import type { Printer, ProductionCenter } from '../../types';
import { confirmDelete, showDone, showError } from '../../utils/adminNotice';
import { centerLabel, centerOptions } from '../../utils/centers';
import { formatDateTime } from '../../utils/time';

type Fields = {
  name: string;
  ip: string;
  port: number;
  productionCenter: ProductionCenter;
  isActive: boolean;
};

const EMPTY: Fields = {
  name: '',
  ip: '',
  port: 9100,
  productionCenter: 'KITCHEN',
  isActive: true,
};

export function PrintersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Printer | 'new' | null>(null);
  const printers = useQuery({ queryKey: ['printer', 'list'], queryFn: printersApi.list });
  const status = useQuery({ queryKey: ['printer', 'status'], queryFn: printersApi.status });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['printer'] });

  const form = useForm<Fields>({
    initialValues: EMPTY,
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      ip: (v) => (v.trim() ? null : t('auth.required')),
      port: (v) => (v > 0 ? null : t('auth.required')),
    },
  });
  const openForm = (printer: Printer | 'new') => {
    form.setValues(
      printer === 'new'
        ? EMPTY
        : {
            name: printer.name,
            ip: printer.ip,
            port: printer.port,
            productionCenter: printer.productionCenter ?? 'KITCHEN',
            isActive: printer.isActive !== false,
          },
    );
    form.clearErrors();
    setEditing(printer);
  };

  const save = useMutation({
    mutationFn: (values: Fields) => {
      const body = { ...values, name: values.name.trim(), ip: values.ip.trim() };
      return editing && editing !== 'new'
        ? printersApi.update(editing._id, body)
        : printersApi.create(body);
    },
    onSuccess: () => {
      showDone();
      setEditing(null);
    },
    onError: showError,
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => printersApi.remove(id),
    onSuccess: () => showDone(),
    onError: showError,
    onSettled: refresh,
  });

  return (
    <AdminPageFrame
      title={t('admin.printers')}
      hint={t('printers.hint')}
      actions={
        <Button leftSection={<IconPlus size={16} />} onClick={() => openForm('new')}>
          {t('printers.add')}
        </Button>
      }
    >
      {status.data && (
        <Badge size="lg" color={status.data.online ? 'teal' : 'red'} variant="light">
          {t(status.data.online ? 'printers.online' : 'printers.offline')}
        </Badge>
      )}
      {printers.isLoading && <Loader color="teal" />}
      {printers.data?.length === 0 && <Text c="#55625b">{t('printers.none')}</Text>}
      {(printers.data ?? []).map((printer) => (
        <Card key={printer._id} withBorder radius="md" bg="#faf7f1" padding="md">
          <Group justify="space-between" gap="sm">
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <Text fw={700}>{printer.name}</Text>
              <Text size="sm" c="#55625b">
                {centerLabel(printer.productionCenter)} · {printer.ip}:{printer.port}
              </Text>
              {printer.isActive === false && (
                <Badge color="gray" variant="light">
                  {t('app.off')}
                </Badge>
              )}
            </div>
            <Group gap={8} wrap="nowrap">
              <Button variant="light" onClick={() => openForm(printer)}>
                {t('app.edit')}
              </Button>
              <Button
                variant="light"
                color="red"
                onClick={() =>
                  confirmDelete(t('printers.remove'), printer.name, () =>
                    remove.mutate(printer._id),
                  )
                }
              >
                {t('app.delete')}
              </Button>
            </Group>
          </Group>
        </Card>
      ))}

      <PrintingComputers />

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={t(editing === 'new' ? 'printers.add' : 'app.edit')}
      >
        <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
          <Stack>
            <TextInput label={t('app.title')} {...form.getInputProps('name')} />
            <Select
              label={t('menu.center')}
              description={t('printers.centerHint')}
              data={centerOptions()}
              allowDeselect={false}
              {...form.getInputProps('productionCenter')}
            />
            <TextInput
              label={t('printers.address')}
              placeholder="192.168.1.50"
              {...form.getInputProps('ip')}
            />
            <NumberInput
              label={t('printers.port')}
              min={1}
              max={65535}
              allowDecimal={false}
              {...form.getInputProps('port')}
            />
            <Switch
              label={t('printers.active')}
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

/** The programs that stand next to the printers, each with a key of its own. */
function PrintingComputers() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [secret, setSecret] = useState<Secret | null>(null);
  const agents = useQuery({ queryKey: ['printer', 'agents'], queryFn: printersApi.agents });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['printer'] });

  const create = useMutation({
    mutationFn: () => printersApi.createAgent(name.trim()),
    onSuccess: (agent) => {
      setName('');
      setSecret({
        title: `${t('printers.key')} · ${agent.deviceName}`,
        value: agent.token ?? '',
        hint: t('printers.keyHint'),
      });
    },
    onError: showError,
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => printersApi.removeAgent(id),
    onSuccess: () => showDone(),
    onError: showError,
    onSettled: refresh,
  });

  return (
    <Card withBorder radius="md" bg="#faf7f1" padding="md">
      <Stack gap="sm">
        <div>
          <Title order={4}>{t('printers.computers')}</Title>
          <Text size="sm" c="#55625b">
            {t('printers.computersHint')}
          </Text>
        </div>
        {(agents.data ?? []).map((agent) => (
          <Group key={agent._id} justify="space-between" wrap="nowrap">
            <div>
              <Text fw={600}>{agent.deviceName}</Text>
              <Text size="sm" c="#55625b">
                {agent.lastSeenAt
                  ? t('printers.lastSeen', { time: formatDateTime(agent.lastSeenAt) })
                  : t('printers.neverSeen')}
              </Text>
            </div>
            <Button
              variant="light"
              color="red"
              onClick={() =>
                confirmDelete(t('printers.revoke'), agent.deviceName, () =>
                  remove.mutate(agent._id),
                )
              }
            >
              {t('app.delete')}
            </Button>
          </Group>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Group align="flex-end" wrap="nowrap">
            <TextInput
              style={{ flex: 1 }}
              label={t('printers.computerName')}
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />
            <Button type="submit" disabled={!name.trim()} loading={create.isPending}>
              {t('printers.makeKey')}
            </Button>
          </Group>
        </form>
      </Stack>
      <SecretModal secret={secret} onClose={() => setSecret(null)} />
    </Card>
  );
}
// Default export so the router can code-split this screen.
export default PrintersPage;
