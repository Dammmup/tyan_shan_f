import { Button, Flex, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { KitchenOrder } from '../../types';
import { centerLabel } from '../../utils/centers';
import { formatElapsed, formatTime, minutesSince } from '../../utils/time';

const { Text } = Typography;

/** Minutes after which a ticket asks for attention, and then insists. */
const SLOW_MIN = 15;
const LATE_MIN = 25;

interface Props {
  ticket: KitchenOrder;
  now: number;
  actionLabel: string;
  busy: boolean;
  onAction: () => void;
}

export function KitchenTicket({ ticket, now, actionLabel, busy, onAction }: Props) {
  const { t } = useTranslation();
  const waited = minutesSince(ticket.createdAt, now);
  const cooking = ticket.status !== 'READY';
  const pace = !cooking || waited < SLOW_MIN ? '' : waited < LATE_MIN ? 'slow' : 'late';

  return (
    <article className={`ticket${pace ? ` ticket--${pace}` : ''}`}>
      <Flex justify="space-between" align="flex-start" gap={8}>
        <div style={{ minWidth: 0 }}>
          <div className="ticket-table">{ticket.tableName || '—'}</div>
          <Text type="secondary">
            №{ticket.orderNumber} · {ticket.waiterName || '—'}
          </Text>
        </div>
        <Flex vertical align="flex-end" gap={4}>
          <Tag className="ticket-time" color={pace === 'late' ? 'red' : pace ? 'orange' : undefined}>
            {formatElapsed(ticket.createdAt, now)}
          </Tag>
          <Text type="secondary">{formatTime(ticket.createdAt)}</Text>
        </Flex>
      </Flex>

      <ul className="ticket-items">
        {ticket.items.map((item) => (
          <li key={item._id} className={item.cancelled ? 'ticket-item--cancelled' : undefined}>
            <span>
              {item.quantity}× {item.name}
            </span>
            {item.cancelled && <Tag color="red">{t('kitchen.cancelled')}</Tag>}
            {Boolean(item.modifiers?.length) && (
              <div className="line-detail">
                {item.modifiers?.map((m) => m.nameSnapshot).join(', ')}
              </div>
            )}
            {item.note && <div className="line-note">{item.note}</div>}
          </li>
        ))}
      </ul>
      {ticket.orderNote && <div className="line-note">{ticket.orderNote}</div>}

      <Flex align="center" gap={10}>
        <Tag style={{ margin: 0 }}>{centerLabel(ticket.productionCenter)}</Tag>
        <Button
          type="primary"
          size="large"
          style={{ flex: 1, height: 52 }}
          loading={busy}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      </Flex>
    </article>
  );
}
