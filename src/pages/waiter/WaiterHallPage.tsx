import { useMemo, useState, type CSSProperties } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Empty, Flex, Modal, Segmented, Spin, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { hallsApi, ordersApi, shiftsApi, tablesApi } from '../../api/endpoints';
import { StaffHeader } from '../../components/StaffHeader';
import { useNow } from '../../hooks/useNow';
import { useAuthStore } from '../../stores/authStore';
import type { OrderSummary, Table } from '../../types';
import { canOpenPath } from '../../utils/access';
import { apiMessage } from '../../utils/apiError';
import { formatMoney, orderDueTiyns } from '../../utils/money';
import { cashierHome, isAdminEmbeddedFloor, orderPath } from '../../utils/paths';
import { TABLE_STATUS_COLORS } from '../../utils/roles';
import { formatElapsed } from '../../utils/time';

const { Text, Title } = Typography;

/** In case an event gets lost: a dead connection shows itself this soon. */
const POLL_MS = 15_000;
const HALL_KEY = 'tyan-shan-hall';
const GUESTS = Array.from({ length: 12 }, (_, i) => i + 1);

export function WaiterHallPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const embedded = isAdminEmbeddedFloor(useLocation().pathname);
  const user = useAuthStore((s) => s.user);
  const now = useNow();
  const [hallId, setHallId] = useState(() => localStorage.getItem(HALL_KEY) ?? undefined);
  const [seating, setSeating] = useState<Table | null>(null);

  const shift = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: shiftsApi.current,
    refetchInterval: POLL_MS,
  });
  const shiftClosed = shift.isSuccess && shift.data?.status !== 'OPEN';
  const halls = useQuery({ queryKey: ['halls'], queryFn: hallsApi.list });
  // A hall remembered on this device may have been removed since.
  const hall = halls.data?.find((h) => h._id === hallId) ?? halls.data?.[0];
  const tables = useQuery({
    queryKey: ['tables', hall?._id],
    queryFn: () => tablesApi.list(hall?._id),
    enabled: Boolean(hall),
    refetchInterval: POLL_MS,
  });
  const orders = useQuery({
    queryKey: ['orders', 'open'],
    queryFn: ordersApi.listOpen,
    refetchInterval: POLL_MS,
  });
  const orderByTable = useMemo(
    () => new Map((orders.data ?? []).map((o) => [o.tableId, o])),
    [orders.data],
  );

  const goTo = (orderId: string) => navigate(orderPath(orderId, user));
  const pickHall = (id: string) => {
    localStorage.setItem(HALL_KEY, id);
    setHallId(id);
  };

  // The server answers with the open order if someone was faster.
  const seat = useMutation({
    mutationFn: (guests: number) => ordersApi.create({ tableId: seating!._id, guests }),
    onSuccess: (order) => {
      setSeating(null);
      goTo(order._id);
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: () =>
      Promise.all(
        ['tables', 'orders'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });

  const openTable = (table: Table) => {
    const order = orderByTable.get(table._id);
    if (order) goTo(order._id);
    else if (shiftClosed) message.warning(t('waiter.shiftClosed'), 5);
    else setSeating(table);
  };

  const hallSwitch = (halls.data?.length ?? 0) > 1 && (
    <Segmented
      size="large"
      value={hall?._id}
      onChange={pickHall}
      options={(halls.data ?? []).map((h) => ({ value: h._id, label: h.name }))}
    />
  );
  const mayOpenShift = canOpenPath(user, cashierHome(user));

  return (
    <div className={embedded ? 'floor-page floor-page--embedded' : 'floor-page'}>
      {embedded ? (
        <Title level={3} className="floor-page-bar floor-page-title">
          {t('waiter.title')}
        </Title>
      ) : (
        <StaffHeader title={t('waiter.title')} />
      )}

      <div className="floor-page-body">
        {shiftClosed && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 12 }}
            title={t('waiter.shiftClosed')}
            action={
              mayOpenShift ? (
                <Button
                  type="primary"
                  onClick={() => navigate(`${cashierHome(user)}?action=open`)}
                >
                  {t('cashier.openShift')}
                </Button>
              ) : undefined
            }
          />
        )}
        {hallSwitch && <div className="hall-switch">{hallSwitch}</div>}

        {(halls.isLoading || tables.isLoading) && (
          <Flex justify="center" style={{ padding: 48 }}>
            <Spin size="large" />
          </Flex>
        )}
        {tables.isSuccess && !tables.data.length && <Empty description={t('waiter.noTables')} />}

        <div
          className="table-grid"
          style={hallLayout(tables.data?.length ?? 0)}
        >
          {(tables.data ?? []).map((table) => (
            <TableTile
              key={table._id}
              table={table}
              order={orderByTable.get(table._id)}
              mine={orderByTable.get(table._id)?.waiterId === user?.id}
              now={now}
              onOpen={() => openTable(table)}
            />
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(seating)}
        title={`${seating?.name ?? ''} · ${t('waiter.howManyGuests')}`}
        onCancel={() => setSeating(null)}
        footer={null}
      >
        <div className="guest-grid">
          {GUESTS.map((count) => (
            <Button
              key={count}
              size="large"
              type={count === (seating?.seats || seating?.capacity) ? 'primary' : 'default'}
              loading={seat.isPending && seat.variables === count}
              disabled={seat.isPending}
              onClick={() => seat.mutate(count)}
            >
              {count}
            </Button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

/** On a computer: as large as the tiles can be and still fit on one screen. */
function hallLayout(count: number): CSSProperties {
  const columns = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(count * 1.8))));
  const rows = Math.max(1, Math.ceil(count / columns));
  return { '--table-columns': columns, '--table-rows': rows } as CSSProperties;
}

interface TileProps {
  table: Table;
  order?: OrderSummary;
  mine: boolean;
  now: number;
  onOpen: () => void;
}

function TableTile({ table, order, mine, now, onOpen }: TileProps) {
  const { t } = useTranslation();
  const status = order ? 'OCCUPIED' : table.status;
  const ready = order?.status === 'READY';
  const askedForBill = !ready && Boolean(order?.precheckPrintedAt);
  const color = askedForBill ? 'BILL' : status;
  const label = ready
    ? t('waiter.dishesWaiting')
    : askedForBill
      ? t('waiter.precheckShort')
      : t(`tableStatus.${status}`);

  return (
    <button
      type="button"
      className={`table-tile${ready ? ' table-tile--ready' : ''}`}
      disabled={table.status === 'DISABLED'}
      onClick={onOpen}
      style={{ background: TABLE_STATUS_COLORS[color] ?? TABLE_STATUS_COLORS.DISABLED }}
    >
      <span className="table-tile-name">{table.name}</span>
      <span>{label}</span>
      {order && (
        <>
          {orderDueTiyns(order) > 0 && (
            <span className="table-tile-sum">{formatMoney(orderDueTiyns(order))}</span>
          )}
          <Text ellipsis className="table-tile-note">
            {mine ? t('waiter.mine') : order.waiterName} · {formatElapsed(order.createdAt, now)}
          </Text>
        </>
      )}
    </button>
  );
}
