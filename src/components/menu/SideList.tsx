import { ActionIcon, Group, Paper, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

interface Entry {
  _id: string;
  name: string;
}

interface Props<T extends Entry> {
  title: string;
  entries: T[];
  activeId?: string;
  onPick: (id: string) => void;
  onEdit: (entry: T) => void;
  onRemove: (entry: T) => void;
}

/** The column on the left: categories of dishes, or groups of additions. */
export function SideList<T extends Entry>(props: Props<T>) {
  const { title, entries, activeId, onPick, onEdit, onRemove } = props;
  const { t } = useTranslation();
  return (
    <Paper p="sm" withBorder radius="md" bg="#faf7f1" maw={340} w="100%">
      <Text fw={700} mb="xs" px="xs">
        {title}
      </Text>
      <Stack gap={4}>
        {entries.map((entry) => {
          const active = entry._id === activeId;
          return (
            <Group
              key={entry._id}
              gap={4}
              wrap="nowrap"
              style={{ borderRadius: 10, background: active ? '#dcebe5' : undefined }}
            >
              <UnstyledButton
                onClick={() => onPick(entry._id)}
                aria-pressed={active}
                style={{ flex: 1, minHeight: 44, padding: '0 12px', borderRadius: 10 }}
              >
                <Text fw={active ? 700 : 500}>{entry.name}</Text>
              </UnstyledButton>
              <ActionIcon
                variant="subtle"
                aria-label={`${t('app.edit')}: ${entry.name}`}
                onClick={() => onEdit(entry)}
              >
                <IconEdit size={18} />
              </ActionIcon>
              <ActionIcon
                variant="subtle"
                color="red"
                aria-label={`${t('app.delete')}: ${entry.name}`}
                onClick={() => onRemove(entry)}
              >
                <IconTrash size={18} />
              </ActionIcon>
            </Group>
          );
        })}
        {!entries.length && (
          <Text c="#55625b" size="sm" px="xs">
            {t('app.empty')}
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
