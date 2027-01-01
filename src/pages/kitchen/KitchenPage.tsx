import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Col, Empty, Flex, Row, Segmented, Spin, Typography, message, notification } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { kitchenApi } from '../../api/endpoints';
import { StaffHeader } from '../../components/StaffHeader';
import { useNow } from '../../hooks/useNow';
import { ring, useSound } from '../../live/sound';
import { useAuthStore } from '../../stores/authStore';
import type { KitchenOrder, KitchenStatus, ProductionCenter } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { centerLabel, KITCHEN_CENTERS } from '../../utils/centers';
import { isAdminEmbeddedFloor } from '../../utils/paths';
import { connectSocket } from '../../websocket/socket';
import { KitchenTicket } from './KitchenTicket';

const { Title } = Typography;

const POLL_MS = 15_000;
const CENTER_KEY = 'tyan-shan-kitchen-center';

type Column = 'NEW' | 'COOKING' | 'READY';
type Filter = 'ALL' | ProductionCenter;

const COLUMNS: Array<{ key: Column; has: KitchenStatus[]; action: string }> = [
  { key: 'NEW', has: ['NEW'], action: 'kitchen.startCooking' },
  { key: 'COOKING', has: ['ACCEPTED', 'COOKING'], action: 'kitchen.markReady' },
  { key: 'READY', has: ['READY'], action: 'kitchen.markServed' },
];

const NEXT_STEP = {
  NEW: kitchenApi.cooking,
  COOKING: kitchenApi.ready,
  READY: kitchenApi.served,
};

/** Which workshops this person's screen can show. */
function centersFor(role?: string): ProductionCenter[] {
  if (role === 'BAR') return ['BAR'];
  if (role === 'KITCHEN') return [...KITCHEN_CENTERS, 'OTHER'];
  return [...KITCHEN_CENTERS, 'BAR', 'OTHER'];
}

/** Rings when a ticket appears that this very screen has not shown before. */
function useNewTicketBell(tickets: KitchenOrder[] | undefined, filter: Filter) {
  const known = useRef<{ filter: Filter; ids: Set<string> } | null>(null);
  useEffect(() => {
    if (!tickets) return;
    const ids = new Set(tickets.filter((o) => o.status === 'NEW').map((o) => o._id));
    const before = known.current;
    known.current = { filter, ids };
    if (before?.filter !== filter) return;
    if ([...ids].some((id) => !before.ids.has(id))) ring('order');
  }, [tickets, filter]);
}

function useCancelNotice() {
  const { t } = useTranslation();
  const [notify, holder] = notification.useNotification({ placement: 'top', top: 72 });
  useEffect(() => {
    const socket = connectSocket();
    const onCancelled = ({ tableName, items }: { tableName?: string; items: string[] }) => {
      ring('cancelled');
      notify.error({
        duration: 0,
        title: t('kitchen.cancelledFor', { table: tableName ?? '' }),
        description: items.join(', '),
      });
    };
    socket.on('KITCHEN_ITEMS_CANCELLED', onCancelled);
    return () => void socket.off('KITCHEN_ITEMS_CANCELLED', onCancelled);
  }, [notify, t]);
  return holder;
}

export function KitchenPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const embedded = isAdminEmbeddedFloor(useLocation().pathname);
  const role = useAuthStore((s) => s.user?.role);
  const now = useNow();
  const sound = useSound();
  const centers = centersFor(role);
  const [filter, setFilter] = useState<Filter>(() => {
    const saved = localStorage.getItem(CENTER_KEY) as Filter | null;
    return saved && centers.includes(saved as ProductionCenter) ? saved : 'ALL';
  });

  const board = useQuery({
    queryKey: ['kitchen'],
    queryFn: kitchenApi.list,
    refetchInterval: POLL_MS,
  });
  const tickets = board.data?.filter((o) =>
    filter === 'ALL' ? centers.includes(o.productionCenter) : o.productionCenter === filter,
  );
  useNewTicketBell(tickets, filter);
  const cancelNotice = useCancelNotice();

  const step = useMutation({
    mutationFn: ({ id, from }: { id: string; from: Column }) => NEXT_STEP[from](id),
    onError: (error) => message.error(apiMessage(error), 5),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['kitchen'] }),
  });

  const pickFilter = (value: Filter) => {
    localStorage.setItem(CENTER_KEY, value);
    setFilter(value);
  };

  return (
    <div className={embedded ? 'floor-page floor-page--embedded' : 'floor-page'}>
      {cancelNotice}
      {embedded ? (
        <Title level={3} className="floor-page-bar floor-page-title">
          {t('kitchen.title')}
        </Title>
      ) : (
        <StaffHeader title={t('kitchen.title')} />
      )}
      <div className="floor-page-body">
        {sound.on && sound.waiting && (
          <Alert type="info" showIcon title={t('app.touchForSound')} style={{ marginBottom: 12 }} />
        )}
        {board.isError && (
          <Alert
            type="error"
            showIcon
            title={apiMessage(board.error)}
            style={{ marginBottom: 12 }}
          />
        )}
        {centers.length > 1 && (
          <div className="hall-switch">
            <Segmented<Filter>
              size="large"
              value={filter}
              onChange={pickFilter}
              options={[
                { value: 'ALL', label: t('kitchen.allCenters') },
                ...centers
                  .filter((c) => c !== 'OTHER')
                  .map((c) => ({ value: c, label: centerLabel(c) })),
              ]}
            />
          </div>
        )}
        {board.isLoading ? (
          <Flex justify="center" style={{ padding: 48 }}>
            <Spin size="large" />
          </Flex>
        ) : (
          <Row gutter={[12, 12]}>
            {COLUMNS.map((column) => {
              const rows = (tickets ?? []).filter((o) => column.has.includes(o.status));
              return (
                <Col xs={24} md={8} key={column.key}>
                  <div className="kitchen-column-title">
                    <span>{t(`kitchenStatus.${column.key}`)}</span>
                    <span>{rows.length}</span>
                  </div>
                  {!rows.length && (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={t('kitchen.empty')}
                    />
                  )}
                  {rows.map((ticket) => (
                    <KitchenTicket
                      key={ticket._id}
                      ticket={ticket}
                      now={now}
                      actionLabel={t(column.action)}
                      busy={step.isPending && step.variables.id === ticket._id}
                      onAction={() => step.mutate({ id: ticket._id, from: column.key })}
                    />
                  ))}
                </Col>
              );
            })}
          </Row>
        )}
      </div>
    </div>
  );
}
