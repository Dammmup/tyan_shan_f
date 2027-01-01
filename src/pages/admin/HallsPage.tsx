import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionIcon,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { hallsApi, tablesApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { useAuthStore } from '../../stores/authStore';
import type { Hall, Table } from '../../types';
import { confirmDelete, showDone, showError } from '../../utils/adminNotice';
import { orderPath } from '../../utils/paths';
import { TABLE_STATUS_COLORS } from '../../utils/roles';

const DEFAULT_SEATS = 4;

export function HallsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<string | null>(null);
  const [hallForm, setHallForm] = useState<Hall | 'new' | null>(null);
  const [tableForm, setTableForm] = useState<Table | 'new' | null>(null);

  const halls = useQuery({ queryKey: ['halls'], queryFn: hallsApi.list });
  const hall = halls.data?.find((h) => h._id === picked) ?? halls.data?.[0];
  const tables = useQuery({
    queryKey: ['tables', hall?._id],
    queryFn: () => tablesApi.list(hall!._id),
    enabled: Boolean(hall),
  });

  const refresh = () =>
    Promise.all(
      ['halls', 'tables'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  const removeHall = useMutation({
    mutationFn: (id: string) => hallsApi.remove(id),
    onSuccess: () => {
      setPicked(null);
      showDone();
    },
    onError: showError,
    onSettled: refresh,
  });
  const removeTable = useMutation({
    mutationFn: (id: string) => tablesApi.remove(id),
    onSuccess: () => showDone(),
    onError: showError,
    onSettled: refresh,
  });

  return (
    <AdminPageFrame
      title={t('admin.halls')}
      actions={
        <>
          <Button
            variant="light"
            leftSection={<IconPlus size={16} />}
            onClick={() => setHallForm('new')}
          >
            {t('admin.addHall')}
          </Button>
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => setTableForm('new')}
            disabled={!hall}
          >
            {t('admin.addTable')}
          </Button>
        </>
      }
    >
      {halls.isLoading && <Loader color="teal" />}
      {hall && (
        <Group>
          <SegmentedControl
           
            data={(halls.data ?? []).map((h) => ({ value: h._id, label: h.name }))}
            value={hall._id}
            onChange={setPicked}
          />
          <ActionIcon
            variant="light"
            aria-label={`${t('app.edit')}: ${hall.name}`}
            onClick={() => setHallForm(hall)}
          >
            <IconEdit size={18} />
          </ActionIcon>
          <ActionIcon
            variant="light"
            color="red"
            aria-label={`${t('app.delete')}: ${hall.name}`}
            onClick={() =>
              confirmDelete(t('admin.deleteHallConfirm'), hall.name, () =>
                removeHall.mutate(hall._id),
              )
            }
          >
            <IconTrash size={18} />
          </ActionIcon>
        </Group>
      )}

      {tables.data?.length === 0 && <Text c="#55625b">{t('app.empty')}</Text>}
      {(tables.data ?? []).map((table) => (
        <Card key={table._id} withBorder radius="md" bg="#faf7f1" padding="sm">
          <Group justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Group gap={8}>
                <span
                  aria-hidden
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: TABLE_STATUS_COLORS[table.status],
                  }}
                />
                <Text fw={700}>{table.name}</Text>
              </Group>
              <Text size="sm" c="#55625b">
                {t(`tableStatus.${table.status}`)} · {t('admin.seats')}:{' '}
                {table.seats || table.capacity || '—'}
              </Text>
            </div>
            <Group gap={8} wrap="nowrap">
              {table.currentOrderId && (
                <Button
                  variant="light"
                  onClick={() => navigate(orderPath(table.currentOrderId!, user))}
                >
                  {t('waiter.openOrder')}
                </Button>
              )}
              <ActionIcon
                variant="light"
                aria-label={`${t('app.edit')}: ${table.name}`}
                onClick={() => setTableForm(table)}
              >
                <IconEdit size={18} />
              </ActionIcon>
              <ActionIcon
                variant="light"
                color="red"
                aria-label={`${t('app.delete')}: ${table.name}`}
                onClick={() =>
                  confirmDelete(t('admin.deleteTableConfirm'), table.name, () =>
                    removeTable.mutate(table._id),
                  )
                }
              >
                <IconTrash size={18} />
              </ActionIcon>
            </Group>
          </Group>
        </Card>
      ))}

      <NameNumberModal
        key={`hall-${hallForm === 'new' ? 'new' : hallForm?._id}`}
        opened={hallForm !== null}
        onClose={() => setHallForm(null)}
        title={t(hallForm === 'new' ? 'admin.addHall' : 'app.edit')}
        numberLabel={t('admin.sortOrder')}
        min={0}
        initial={
          hallForm && hallForm !== 'new'
            ? { name: hallForm.name, number: hallForm.sortOrder ?? 0 }
            : { name: '', number: (halls.data?.length ?? 0) + 1 }
        }
        onSave={async ({ name, number }) => {
          const body = { name, sortOrder: number };
          if (hallForm && hallForm !== 'new') await hallsApi.update(hallForm._id, body);
          else setPicked((await hallsApi.create(body))._id);
        }}
        onSettled={refresh}
      />
      <NameNumberModal
        key={`table-${tableForm === 'new' ? 'new' : tableForm?._id}`}
        opened={tableForm !== null}
        onClose={() => setTableForm(null)}
        title={t(tableForm === 'new' ? 'admin.addTable' : 'app.edit')}
        numberLabel={t('admin.seats')}
        min={1}
        initial={
          tableForm && tableForm !== 'new'
            ? { name: tableForm.name, number: tableForm.seats || DEFAULT_SEATS }
            : { name: '', number: DEFAULT_SEATS }
        }
        onSave={async ({ name, number }) => {
          if (tableForm && tableForm !== 'new') {
            await tablesApi.update(tableForm._id, { name, seats: number });
          } else {
            await tablesApi.create({ name, seats: number, hallId: hall!._id });
          }
        }}
        onSettled={refresh}
      />
    </AdminPageFrame>
  );
}

type Values = { name: string; number: number };

interface ModalProps {
  opened: boolean;
  title: string;
  numberLabel: string;
  min: number;
  initial: Values;
  onClose: () => void;
  onSave: (values: Values) => Promise<unknown>;
  onSettled: () => void;
}

/** A hall and a table are both a name and one number. */
function NameNumberModal(props: ModalProps) {
  const { opened, title, numberLabel, min, initial, onClose, onSave, onSettled } = props;
  const { t } = useTranslation();
  const form = useForm<Values>({
    initialValues: initial,
    validate: {
      name: (v) => (v.trim() ? null : t('auth.required')),
      number: (v) => (Number(v) >= min ? null : t('auth.required')),
    },
  });
  const save = useMutation({
    mutationFn: ({ name, number }: Values) => onSave({ name: name.trim(), number: Number(number) }),
    onSuccess: () => {
      showDone();
      onClose();
    },
    onError: showError,
    onSettled,
  });

  return (
    <Modal opened={opened} onClose={onClose} title={title}>
      <form onSubmit={form.onSubmit((values) => save.mutate(values))}>
        <Stack>
          <TextInput label={t('app.title')} {...form.getInputProps('name')} />
          <NumberInput
            label={numberLabel}
            min={min}
            allowDecimal={false}
            {...form.getInputProps('number')}
          />
          <Button type="submit" loading={save.isPending}>
            {t('app.save')}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
// Default export so the router can code-split this screen.
export default HallsPage;
