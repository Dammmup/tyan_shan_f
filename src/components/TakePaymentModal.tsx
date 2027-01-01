import { Flex, Modal } from 'antd';
import { useTranslation } from 'react-i18next';
import type { OrderSummary } from '../types';
import { BillTotals } from './order/BillTotals';
import { PaymentForm } from './PaymentForm';

interface Props {
  open: boolean;
  order: OrderSummary;
  onClose: () => void;
  onPaid: () => void;
  blocked?: string;
}

/**
 * Settle a check where the guest is sitting.
 *
 * The waiter walking to the till and queueing behind the cashier is the thing
 * this app exists to remove. Opening and closing the shift deliberately stays
 * with the cashier — the drawer remains one person's responsibility.
 */
export function TakePaymentModal({ open, order, onClose, onPaid, blocked }: Props) {
  const { t } = useTranslation();
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`${t('waiter.payAtTable')} · ${order.tableName ?? ''}`}
      footer={null}
      destroyOnHidden
    >
      <Flex vertical gap={16}>
        <BillTotals order={order} />
        <PaymentForm
          order={order}
          blocked={blocked}
          onPaid={() => {
            onClose();
            onPaid();
          }}
        />
      </Flex>
    </Modal>
  );
}
