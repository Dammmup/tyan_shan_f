import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Checkbox, Flex, Modal, Segmented, Select, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { tablesApi } from '../../api/endpoints';
import { ordersApi } from '../../api/endpoints';
import type { Order } from '../../types';
import { apiMessage } from '../../utils/apiError';

const { Text } = Typography;

interface Props {
  open: boolean;
  order: Order;
  /** Senior staff may join another table's bill; a waiter, only a free table. */
  mayJoin: boolean;
  onClose: () => void;
  onMoved: (orderId: string) => void;
}

/** Move the whole party, or some of the dishes, to another table. */
export function TransferModal({ open, order, mayJoin, onClose, onMoved }: Props) {
  const { t } = useTranslation();
  const [whole, setWhole] = useState(true);
  const [itemIds, setItemIds] = useState<string[]>([]);
  const [tableId, setTableId] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setWhole(true);
    setItemIds([]);
    setTableId(undefined);
  }, [open]);

  const tables = useQuery({
    queryKey: ['tables', 'all'],
    queryFn: () => tablesApi.list(),
    enabled: open,
    staleTime: 0,
  });
  const options = (tables.data ?? [])
    .filter((table) => table._id !== order.tableId && table.status !== 'DISABLED')
    .filter((table) => mayJoin || table.status !== 'OCCUPIED')
    .map((table) => ({
      value: table._id,
      label:
        table.status === 'OCCUPIED'
          ? `${table.name} (${t('tableStatus.OCCUPIED')})`
          : table.name,
    }));

  // Served dishes stay with the bill unless everything moves.
  const movable = order.items.filter((i) => !['SERVED', 'CANCELLED'].includes(i.status));

  const move = useMutation({
    mutationFn: () =>
      ordersApi.transfer(order._id, {
        targetTableId: tableId!,
        itemIds: whole ? undefined : itemIds,
      }),
    onSuccess: ({ target }) => {
      message.success(t('waiter.transferDone'));
      onClose();
      onMoved(target._id);
    },
    onError: (error) => message.error(apiMessage(error), 6),
  });

  return (
    <Modal
      open={open}
      title={`${t('waiter.transfer')} · ${order.tableName ?? ''}`}
      onCancel={onClose}
      onOk={() => move.mutate()}
      confirmLoading={move.isPending}
      okButtonProps={{ disabled: !tableId || (!whole && !itemIds.length) }}
      okText={t('waiter.transferConfirm')}
    >
      <Flex vertical gap={14}>
        <Segmented
          block
          size="large"
          value={whole ? 'whole' : 'items'}
          onChange={(v) => setWhole(v === 'whole')}
          options={[
            { value: 'whole', label: t('waiter.transferWhole') },
            { value: 'items', label: t('waiter.transferSome'), disabled: !movable.length },
          ]}
        />
        {!whole && (
          <Checkbox.Group
            className="option-list"
            value={itemIds}
            onChange={setItemIds}
            options={movable.map((i) => ({
              value: i._id,
              label: `${i.quantity}× ${i.nameSnapshot}`,
            }))}
          />
        )}
        <Select
          size="large"
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          placeholder={t('waiter.selectTable')}
          value={tableId}
          onChange={setTableId}
          options={options}
          loading={tables.isLoading}
        />
        <Text type="secondary">
          {t(mayJoin ? 'waiter.transferHint' : 'waiter.transferFreeOnly')}
        </Text>
      </Flex>
    </Modal>
  );
}
