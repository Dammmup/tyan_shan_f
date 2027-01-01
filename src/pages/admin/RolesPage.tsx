import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Card,
  Checkbox,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { rolesApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import type { Role } from '../../types';
import { confirmDelete, showDone, showError } from '../../utils/adminNotice';
import { PERMISSION_GROUPS } from '../../utils/permissions';

type Fields = { name: string; permissions: string[] };

/** The server never lets these two be narrowed. */
const FULL_ACCESS = ['OWNER', 'ADMIN'];

export function RolesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const roles = useQuery({ queryKey: ['roles'], queryFn: rolesApi.list });
  const [editing, setEditing] = useState<Role | 'new' | null>(null);
  const system = editing !== null && editing !== 'new' && Boolean(editing.isSystem);

  const form = useForm<Fields>({
    initialValues: { name: '', permissions: [] },
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      permissions: (v) => (v.length ? null : t('roles_page.pickOne')),
    },
  });
  const nameOf = (role: Role) => t(`roles.${role.name}`, { defaultValue: role.name });

  const openForm = (role: Role | 'new') => {
    form.setValues(
      role === 'new'
        ? { name: '', permissions: [] }
        : { name: role.isSystem ? nameOf(role) : role.name, permissions: [...role.permissions] },
    );
    form.clearErrors();
    setEditing(role);
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['roles'] });

  const save = useMutation({
    mutationFn: ({ name, permissions }: Fields) => {
      if (editing === 'new') return rolesApi.create({ name: name.trim(), permissions });
      return rolesApi.update(editing!._id, {
        permissions,
        ...(system ? {} : { name: name.trim() }),
      });
    },
    onSuccess: () => {
      showDone();
      setEditing(null);
    },
    onError: showError,
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (role: Role) => rolesApi.remove(role._id),
    onSuccess: () => showDone(),
    onError: showError,
    onSettled: refresh,
  });

  return (
    <AdminPageFrame
      title={t('admin.roles')}
      hint={t('roles_page.hint')}
      actions={
        <Button leftSection={<IconPlus size={16} />} onClick={() => openForm('new')}>
          {t('app.create')}
        </Button>
      }
    >
      {roles.isLoading && <Loader color="teal" />}
      {(roles.data ?? []).map((role) => {
        const full = FULL_ACCESS.includes(role.name);
        return (
          <Card key={role._id} withBorder radius="md" bg="#faf7f1" padding="md">
            <Group justify="space-between" wrap="nowrap" align="flex-start">
              <div style={{ minWidth: 0 }}>
                <Text fw={700}>{nameOf(role)}</Text>
                <Text size="sm" c="#55625b">
                  {full
                    ? t('roles_page.fullAccess')
                    : role.permissions.map((p) => t(`permission.${p}`)).join(', ')}
                </Text>
              </div>
              {!full && (
                <Group gap={8} wrap="nowrap">
                  <Button variant="light" onClick={() => openForm(role)}>
                    {t('app.edit')}
                  </Button>
                  {!role.isSystem && (
                    <Button
                      variant="light"
                      color="red"
                      onClick={() =>
                        confirmDelete(t('app.delete'), nameOf(role), () => remove.mutate(role))
                      }
                    >
                      {t('app.delete')}
                    </Button>
                  )}
                </Group>
              )}
            </Group>
          </Card>
        );
      })}

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={t(editing === 'new' ? 'app.create' : 'app.edit')}
        size="lg"
      >
        <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
          <Stack>
            <TextInput label={t('auth.name')} disabled={system} {...form.getInputProps('name')} />
            <Checkbox.Group {...form.getInputProps('permissions')}>
              <Stack gap="md">
                {PERMISSION_GROUPS.map((group) => (
                  <div key={group.key}>
                    <Text fw={700} mb={6}>
                      {t(`permissionGroup.${group.key}`)}
                    </Text>
                    <Stack gap={10}>
                      {group.permissions.map((p) => (
                        <Checkbox key={p} value={p} label={t(`permission.${p}`)} />
                      ))}
                    </Stack>
                  </div>
                ))}
              </Stack>
            </Checkbox.Group>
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
export default RolesPage;
