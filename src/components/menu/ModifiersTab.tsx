import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Modifier, ModifierGroup } from '../../types';
import { confirmDelete } from '../../utils/adminNotice';
import { formatMoney } from '../../utils/money';
import { ModifierGroupModal, ModifierModal } from './ModifierModals';
import { SideList } from './SideList';
import { useMenuChange } from './useMenuChange';

export function ModifiersTab() {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string>();
  const [group, setGroup] = useState<ModifierGroup | 'new' | null>(null);
  const [modifier, setModifier] = useState<Modifier | 'new' | null>(null);

  const groups = useQuery({ queryKey: ['modifier-groups'], queryFn: menuApi.modifierGroups });
  const active = groups.data?.find((g) => g._id === picked) ?? groups.data?.[0];
  const modifiers = useQuery({
    queryKey: ['modifiers', active?._id],
    queryFn: () => menuApi.modifiers(active!._id),
    enabled: Boolean(active),
  });
  const removeGroup = useMenuChange(
    (id: string) => menuApi.removeModifierGroup(id),
    () => setPicked(undefined),
  );
  const removeModifier = useMenuChange((id: string) => menuApi.removeModifier(id));

  return (
    <Stack>
      <Group justify="flex-end">
        <Button
          variant="light"
          leftSection={<IconPlus size={16} />}
          onClick={() => setGroup('new')}
        >
          {t('menu.addGroup')}
        </Button>
        <Button
          leftSection={<IconPlus size={16} />}
          disabled={!active}
          onClick={() => setModifier('new')}
        >
          {t('menu.addModifier')}
        </Button>
      </Group>
      <Group align="flex-start" wrap="wrap">
        <SideList
          title={t('admin.modifierGroups')}
          entries={groups.data ?? []}
          activeId={active?._id}
          onPick={setPicked}
          onEdit={setGroup}
          onRemove={(g) =>
            confirmDelete(t('menu.removeGroup'), g.name, () => removeGroup.mutate(g._id))
          }
        />
        <Paper p="sm" withBorder radius="md" bg="#faf7f1" style={{ flex: '1 1 320px', minWidth: 0 }}>
          <Stack gap="xs">
            {modifiers.data?.length === 0 && <Text c="#55625b">{t('app.empty')}</Text>}
            {(modifiers.data ?? []).map((m) => (
              <Group key={m._id} justify="space-between" wrap="nowrap">
                <div>
                  <Text fw={600}>{m.name}</Text>
                  <Text size="sm" c="#55625b">
                    {m.priceTiyns ? `+ ${formatMoney(m.priceTiyns)}` : t('menu.noExtra')}
                  </Text>
                </div>
                <Group gap={6} wrap="nowrap">
                  <ActionIcon
                    variant="light"
                    aria-label={`${t('app.edit')}: ${m.name}`}
                    onClick={() => setModifier(m)}
                  >
                    <IconEdit size={18} />
                  </ActionIcon>
                  <ActionIcon
                    variant="light"
                    color="red"
                    aria-label={`${t('app.delete')}: ${m.name}`}
                    onClick={() =>
                      confirmDelete(t('menu.removeModifier'), m.name, () =>
                        removeModifier.mutate(m._id),
                      )
                    }
                  >
                    <IconTrash size={18} />
                  </ActionIcon>
                </Group>
              </Group>
            ))}
          </Stack>
        </Paper>
      </Group>
      {group !== null && (
        <ModifierGroupModal group={group === 'new' ? null : group} onClose={() => setGroup(null)} />
      )}
      {modifier !== null && active && (
        <ModifierModal
          modifier={modifier === 'new' ? null : modifier}
          groupId={active._id}
          onClose={() => setModifier(null)}
        />
      )}
    </Stack>
  );
}
