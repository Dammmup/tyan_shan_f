import { Button, Flex, Popconfirm, Tag, Typography } from 'antd';
import { CheckOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { OrderItem, OrderItemStatus } from '../../types';
import { formatMoney } from '../../utils/money';

const { Text } = Typography;

const STATUS_COLOR: Record<OrderItemStatus, string> = {
  NEW: 'default',
  SENT: 'blue',
  COOKING: 'orange',
  READY: 'green',
  SERVED: 'default',
  CANCELLED: 'red',
};

interface Props {
  items: OrderItem[];
  canCancel: (item: OrderItem) => boolean;
  onCancel: (item: OrderItem) => void;
  onServed: (item: OrderItem) => void;
  busy: boolean;
}

/** Dishes on the bill: what it is, where it stands, and what can be done with it. */
export function OrderLines({ items, canCancel, onCancel, onServed, busy }: Props) {
  const { t } = useTranslation();
  return (
    <Flex vertical>
      {items.map((item) => {
        const options = (item.modifiers ?? []).map((m) => m.nameSnapshot).filter(Boolean);
        return (
          <Flex key={item._id} className="order-line" justify="space-between" gap={12}>
            <div style={{ minWidth: 0 }}>
              <Text strong>
                {item.quantity}× {item.nameSnapshot}
              </Text>
              {options.length > 0 && <div className="line-detail">{options.join(', ')}</div>}
              {item.note && <div className="line-note">{item.note}</div>}
              <Flex gap={8} align="center" wrap="wrap">
                <Text type="secondary">{formatMoney(item.lineTotalTiyns)}</Text>
                <Tag color={STATUS_COLOR[item.status]} style={{ margin: 0 }}>
                  {t(`itemStatus.${item.status}`)}
                </Tag>
              </Flex>
            </div>
            <Flex gap={8} align="center">
              {item.status === 'READY' && (
                <Button
                  size="large"
                  type="primary"
                  icon={<CheckOutlined />}
                  disabled={busy}
                  aria-label={`${t('waiter.served')}: ${item.nameSnapshot}`}
                  onClick={() => onServed(item)}
                />
              )}
              {canCancel(item) &&
                (item.status === 'NEW' ? (
                  <Button
                    size="large"
                    danger
                    icon={<DeleteOutlined />}
                    disabled={busy}
                    aria-label={`${t('app.delete')}: ${item.nameSnapshot}`}
                    onClick={() => onCancel(item)}
                  />
                ) : (
                  <Popconfirm
                    title={t('waiter.cancelSent', { dish: item.nameSnapshot })}
                    description={t('waiter.cancelSentHint')}
                    okText={t('app.yes')}
                    cancelText={t('app.no')}
                    okButtonProps={{ danger: true }}
                    onConfirm={() => onCancel(item)}
                  >
                    <Button
                      size="large"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={busy}
                      aria-label={`${t('app.delete')}: ${item.nameSnapshot}`}
                    />
                  </Popconfirm>
                ))}
            </Flex>
          </Flex>
        );
      })}
    </Flex>
  );
}
