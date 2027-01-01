import { useState } from 'react';
import { Empty, Flex, Input, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNow } from '../../hooks/useNow';
import type { OrderSummary } from '../../types';
import { formatMoney, orderDueTiyns } from '../../utils/money';
import { formatElapsed } from '../../utils/time';

const { Text } = Typography;

interface Props {
  orders: OrderSummary[];
  selectedId?: string;
  onSelect: (orderId: string) => void;
}

/** Bills waiting to be paid; those the guest has already seen come first. */
export function OpenOrdersList({ orders, selectedId, onSelect }: Props) {
  const { t } = useTranslation();
  const now = useNow();
  const [search, setSearch] = useState('');

  const wanted = search.trim().toLowerCase();
  const rows = orders
    .filter((o) =>
      `${o.tableName ?? ''} ${o.number ?? ''} ${o.waiterName ?? ''}`.toLowerCase().includes(wanted),
    )
    .sort((a, b) => Number(Boolean(b.precheckPrintedAt)) - Number(Boolean(a.precheckPrintedAt)));

  return (
    <Flex vertical gap={8}>
      {orders.length > 6 && (
        <Input.Search
          allowClear
          size="large"
          placeholder={t('cashier.findOrder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {!rows.length && <Empty description={t('app.empty')} />}
      {rows.map((order) => (
        <button
          key={order._id}
          type="button"
          className={`order-row order-row--button${selectedId === order._id ? ' order-row--selected' : ''}`}
          aria-pressed={selectedId === order._id}
          onClick={() => onSelect(order._id)}
        >
          <Flex justify="space-between" gap={12} align="flex-start">
            <div style={{ minWidth: 0 }}>
              <Text strong style={{ fontSize: 16 }}>
                {order.tableName || '—'}
              </Text>{' '}
              {order.precheckPrintedAt && (
                <Tag color="orange" style={{ margin: 0 }}>
                  {t('waiter.precheck')}
                </Tag>
              )}
              <br />
              <Text type="secondary">
                {[order.waiterName, `№${order.number}`, formatElapsed(order.createdAt, now)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </div>
            <Text strong style={{ whiteSpace: 'nowrap' }}>{formatMoney(orderDueTiyns(order))}</Text>
          </Flex>
        </button>
      ))}
    </Flex>
  );
}
