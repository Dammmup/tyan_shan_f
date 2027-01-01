import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Group,
  Loader,
  Menu,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconDots, IconPlus } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { rolesApi, usersApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { SecretModal, type Secret } from '../../components/SecretModal';
import type { Employee } from '../../types';
import { confirmDelete, showDone, showError } from '../../utils/adminNotice';
import { randomPassword } from '../../utils/randomPassword';

type Fields = { name: string; email: string; password: string; roleId: string; withPin: boolean };

const EMPTY: Fields = { name: '', email: '', password: '', roleId: '', withPin: true };
const MIN_PASSWORD = 8;

export function EmployeesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);
  const [pinFor, setPinFor] = useState<Employee | null>(null);
  const [secret, setSecret] = useState<Secret | null>(null);

  const users = useQuery({ queryKey: ['users'], queryFn: usersApi.list });
  const roles = useQuery({ queryKey: ['roles'], queryFn: rolesApi.list });
  const roleName = (name?: string) => (name ? t(`roles.${name}`, { defaultValue: name }) : '—');
  const roleOptions = (roles.data ?? [])
    .filter((r) => r.assignable)
    .map((r) => ({ value: r._id, label: roleName(r.name) }));

  const isNew = editing === 'new';
  const form = useForm<Fields>({
    initialValues: EMPTY,
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      email: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? null : t('employees.emailWrong')),
      password: (v) => (!isNew || v.length >= MIN_PASSWORD ? null : t('auth.passwordShort')),
      roleId: (v) => (v ? null : t('auth.required')),
    },
  });

  const openForm = (employee: Employee | 'new') => {
    form.setValues(
      employee === 'new'
        ? { ...EMPTY, password: randomPassword() }
        : {
            ...EMPTY,
            name: employee.name,
            email: employee.email ?? '',
            roleId: employee.roleId,
          },
    );
    form.clearErrors();
    setEditing(employee);
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['users'] });

  const save = useMutation({
    mutationFn: async (values: Fields) => {
      const body = {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        roleId: values.roleId,
      };
      if (editing && editing !== 'new') {
        await usersApi.update(editing.id, body);
        return null;
      }
      const created = await usersApi.create({ ...body, password: values.password });
      const pin = values.withPin ? (await usersApi.setPin(created.id)).generatedPin : undefined;
      return { ...body, password: values.password, pin };
    },
    onSuccess: (created) => {
      setEditing(null);
      if (!created) {
        showDone();
        return;
      }
      setSecret({
        title: created.name,
        value: [
          `${t('auth.email')}: ${created.email}`,
          `${t('auth.password')}: ${created.password}`,
          created.pin ? `PIN: ${created.pin}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
    },
    onError: showError,
    onSettled: refresh,
  });

  const newPassword = useMutation({
    mutationFn: (employee: Employee) => usersApi.setPassword(employee.id),
    onSuccess: ({ generatedPassword }, employee) =>
      setSecret({
        title: `${t('employees.newPassword')} · ${employee.name}`,
        value: generatedPassword ?? '',
        hint: t('employees.passwordHint'),
      }),
    onError: showError,
  });

  const archive = useMutation({
    mutationFn: (employee: Employee) => usersApi.archive(employee.id),
    onSuccess: () => showDone(),
    onError: showError,
    onSettled: refresh,
  });

  return (
    <AdminPageFrame
      title={t('admin.employees')}
      hint={t('employees.hint')}
      actions={
        <Button leftSection={<IconPlus size={16} />} onClick={() => openForm('new')}>
          {t('employees.add')}
        </Button>
      }
    >
      <Paper p="md" withBorder radius="md" bg="#faf7f1">
        {users.isLoading && <Loader color="teal" />}
        <Table.ScrollContainer minWidth={320}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('auth.name')}</Table.Th>
                <Table.Th>{t('employees.role')}</Table.Th>
                <Table.Th>PIN</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {(users.data ?? []).map((employee) => (
                <Table.Tr key={employee.id}>
                  <Table.Td>
                    <Text fw={600}>{employee.name}</Text>
                    <Text size="sm" c="#55625b" style={{ overflowWrap: 'anywhere' }}>
                      {employee.email}
                    </Text>
                  </Table.Td>
                  <Table.Td>{roleName(employee.roleName)}</Table.Td>
                  <Table.Td>
                    <Badge
                      color={employee.hasPin ? 'teal' : 'orange'}
                      variant="light"
                      style={{ overflow: 'visible' }}
                    >
                      {t(employee.hasPin ? 'employees.pinSet' : 'employees.pinMissing')}
                    </Badge>
                  </Table.Td>
                  <Table.Td ta="right">
                    {employee.canManage && (
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <ActionIcon
                            variant="light"
                            color="teal"
                            aria-label={`${t('app.actions')}: ${employee.name}`}
                          >
                            <IconDots size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => openForm(employee)}>{t('app.edit')}</Menu.Item>
                          <Menu.Item onClick={() => setPinFor(employee)}>
                            {t('employees.newPin')}
                          </Menu.Item>
                          <Menu.Item onClick={() => newPassword.mutate(employee)}>
                            {t('employees.newPassword')}
                          </Menu.Item>
                          <Menu.Item
                            color="red"
                            onClick={() =>
                              confirmDelete(t('employees.dismiss'), employee.name, () =>
                                archive.mutate(employee),
                              )
                            }
                          >
                            {t('employees.dismiss')}
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={t(isNew ? 'employees.add' : 'app.edit')}
      >
        <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
          <Stack>
            <TextInput label={t('auth.name')} {...form.getInputProps('name')} />
            <TextInput
              label={t('auth.email')}
              inputMode="email"
              autoComplete="off"
              {...form.getInputProps('email')}
            />
            <Select
              label={t('employees.role')}
              data={roleOptions}
              {...form.getInputProps('roleId')}
            />
            {isNew && (
              <>
                <TextInput
                  label={t('auth.password')}
                  description={t('employees.passwordMade')}
                  autoComplete="off"
                  {...form.getInputProps('password')}
                />
                <Checkbox
                  label={t('employees.withPin')}
                  {...form.getInputProps('withPin', { type: 'checkbox' })}
                />
              </>
            )}
            <Button type="submit" loading={save.isPending}>
              {t('app.save')}
            </Button>
          </Stack>
        </form>
      </Modal>

      <PinModal
        employee={pinFor}
        onClose={() => setPinFor(null)}
        onMade={(pin, name) => {
          void refresh();
          setSecret({ title: `PIN · ${name}`, value: pin });
        }}
      />
      <SecretModal secret={secret} onClose={() => setSecret(null)} />
    </AdminPageFrame>
  );
}

interface PinProps {
  employee: Employee | null;
  onClose: () => void;
  onMade: (pin: string, name: string) => void;
}

/** One tap makes up a PIN nobody else has; a person may also pick their own. */
function PinModal({ employee, onClose, onMade }: PinProps) {
  const { t } = useTranslation();
  const [own, setOwn] = useState('');
  const close = () => {
    setOwn('');
    onClose();
  };
  const save = useMutation({
    mutationFn: (pin?: string) => usersApi.setPin(employee!.id, pin),
    onSuccess: ({ generatedPin }, pin) => {
      onMade(generatedPin ?? pin ?? '', employee?.name ?? '');
      close();
    },
    onError: showError,
  });

  return (
    <Modal
      opened={Boolean(employee)}
      onClose={close}
      title={`${t('employees.newPin')} · ${employee?.name ?? ''}`}
    >
      <Stack>
        <Button loading={save.isPending && !save.variables} onClick={() => save.mutate(undefined)}>
          {t('employees.makePin')}
        </Button>
        <Group align="flex-end" wrap="nowrap">
          <TextInput
            style={{ flex: 1 }}
            label={t('employees.ownPin')}
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            value={own}
            onChange={(e) => setOwn(e.currentTarget.value.replace(/\D/g, ''))}
          />
          <Button
            variant="light"
            disabled={own.length < 4}
            loading={save.isPending && Boolean(save.variables)}
            onClick={() => save.mutate(own)}
          >
            {t('app.save')}
          </Button>
        </Group>
        <Text size="sm" c="#55625b">
          {t('employees.pinRules')}
        </Text>
      </Stack>
    </Modal>
  );
}
// Default export so the router can code-split this screen.
export default EmployeesPage;
