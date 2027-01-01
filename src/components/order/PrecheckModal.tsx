import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Divider, Flex, Modal, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '../../api/endpoints';
import type { Order } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/money';
import { BillTotals } from './BillTotals';

const { Text } = Typography;

interface Props {
  open: boolean;
  order: Order;
  onClose: () => void;
}

/** A last look with the guest's eyes before the bill is printed. */
export function PrecheckModal({ open, order, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const items = order.items.filter((i) => i.status !== 'CANCELLED');

  const print = useMutation({
    mutationFn: () => ordersApi.precheck(order._id),
    onSuccess: () => {
      message.success(t('waiter.precheckPrinted'));
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['order', order._id] }),
  });

  return (
    <Modal
      open={open}
      title={`${t('waiter.precheckPreview')} · ${order.tableName ?? ''} №${order.number}`}
      onCancel={onClose}
      onOk={() => print.mutate()}
      okText={t('waiter.precheckPrint')}
      confirmLoading={print.isPending}
      okButtonProps={{ size: 'large' }}
      cancelButtonProps={{ size: 'large' }}
    >
      <Flex vertical gap={8} className="bill-lines bill-lines--tall">
        {items.map((item) => {
          const options = (item.modifiers ?? []).map((m) => m.nameSnapshot).filter(Boolean);
          return (
            <Flex key={item._id} justify="space-between" gap={12}>
              <div style={{ minWidth: 0 }}>
                <Text>
                  {item.quantity}× {item.nameSnapshot}
                </Text>
                {options.length > 0 && <div className="line-detail">{options.join(', ')}</div>}
              </div>
              <Text style={{ whiteSpace: 'nowrap' }}>{formatMoney(item.lineTotalTiyns)}</Text>
            </Flex>
          );
        })}
      </Flex>
      <Divider style={{ margin: '12px 0' }} />
      <BillTotals order={order} />
    </Modal>
  );
}
