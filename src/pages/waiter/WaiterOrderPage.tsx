import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Divider,
  Drawer,
  Empty,
  Flex,
  Modal,
  Result,
  Spin,
  Typography,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  DollarOutlined,
  FileTextOutlined,
  MoreOutlined,
  PercentageOutlined,
  SendOutlined,
  StopOutlined,
  SwapOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ordersApi, shiftsApi } from '../../api/endpoints';
import { ApplyDiscountModal } from '../../components/ApplyDiscountModal';
import { AddDishModal } from '../../components/order/AddDishModal';
import { BillTotals } from '../../components/order/BillTotals';
import { DishPicker } from '../../components/order/DishPicker';
import { OrderLines } from '../../components/order/OrderLines';
import { PrecheckModal } from '../../components/order/PrecheckModal';
import { TransferModal } from '../../components/order/TransferModal';
import { SetPrepaidModal } from '../../components/SetPrepaidModal';
import { StaffHeader } from '../../components/StaffHeader';
import { TakePaymentModal } from '../../components/TakePaymentModal';
import { useNow } from '../../hooks/useNow';
import { useQuickAdd } from '../../hooks/useQuickAdd';
import { useHousePolicy } from '../../hooks/useRestaurant';
import { useAuthStore } from '../../stores/authStore';
import type { Order, Product } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney, orderDueTiyns } from '../../utils/money';
import { isAdminEmbeddedFloor, orderPath, waiterHome } from '../../utils/paths';
import {
  canCancelOrderItem,
  canCancelWholeOrder,
  canReduceBill,
  hasPermission,
  isAdminRole,
  isElevatedFloor,
} from '../../utils/roles';
import { formatElapsed, formatTime } from '../../utils/time';

const { Text, Title } = Typography;

type Dialog = 'cart' | 'more' | 'precheck' | 'pay' | 'discount' | 'prepaid' | 'transfer';

export function WaiterOrderPage() {
  const { orderId = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const order = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => ordersApi.get(orderId),
    refetchInterval: 30_000,
  });

  if (order.isLoading) {
    return (
      <Flex justify="center" align="center" style={{ minHeight: '60vh' }}>
        <Spin size="large" />
      </Flex>
    );
  }
  if (!order.data) {
    return (
      <Result
        status="warning"
        title={apiMessage(order.error)}
        extra={[
          <Button key="retry" type="primary" size="large" onClick={() => void order.refetch()}>
            {t('app.retry')}
          </Button>,
          <Button key="back" size="large" onClick={() => navigate(waiterHome(user))}>
            {t('app.back')}
          </Button>,
        ]}
      />
    );
  }
  return <OpenOrder key={orderId} order={order.data} />;
}

function OpenOrder({ order }: { order: Order }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const embedded = isAdminEmbeddedFloor(useLocation().pathname);
  const user = useAuthStore((s) => s.user);
  const policy = useHousePolicy();
  const now = useNow();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const quick = useQuickAdd(order._id);

  const shift = useQuery({ queryKey: ['shift', 'current'], queryFn: shiftsApi.current });
  const noShift = shift.isSuccess && shift.data?.status !== 'OPEN';

  const active = order.items.filter((i) => i.status !== 'CANCELLED');
  const fresh = active.filter((i) => i.status === 'NEW');
  const sent = active.filter((i) => i.status !== 'NEW');
  const ready = active.filter((i) => i.status === 'READY');
  const closed = order.status === 'PAID' || order.status === 'CANCELLED';
  const due = orderDueTiyns(order);

  const counts: Record<string, number> = { ...quick.pending };
  for (const item of fresh) {
    counts[item.productId] = (counts[item.productId] ?? 0) + item.quantity;
  }
  const waiting = Object.values(counts).reduce((sum, n) => sum + n, 0);

  // Once printed, the same bill is not printed twice without a manager.
  const printed = Boolean(order.precheckPrintedAt);
  const changedSince = printed && order.precheckTotalTiyns !== due;
  const mayPrint =
    !closed && active.length > 0 && (!printed || changedSince || isAdminRole(user?.role));
  const mayReduce = canReduceBill(user, order, policy);

  const home = () => navigate(waiterHome(user));
  const openDialog = async (next: Dialog) => {
    await quick.flush();
    setDialog(next);
  };

  const refresh = () =>
    Promise.all(
      ['order', 'orders', 'tables', 'kitchen'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
  const fail = (error: unknown) => message.error(apiMessage(error), 6);

  const send = useMutation({
    mutationFn: async () => {
      await quick.flush();
      return ordersApi.sendToKitchen(order._id);
    },
    onSuccess: () => message.success(t('waiter.sentToKitchen')),
    onError: fail,
    onSettled: refresh,
  });
  const cancelItem = useMutation({
    mutationFn: (itemId: string) => ordersApi.removeItem(order._id, itemId),
    onError: fail,
    onSettled: refresh,
  });
  const served = useMutation({
    mutationFn: (itemIds?: string[]) => ordersApi.markServed(order._id, itemIds),
    onError: fail,
    onSettled: refresh,
  });
  const cancelOrder = useMutation({
    mutationFn: () => ordersApi.cancel(order._id),
    onSuccess: () => {
      message.success(t('waiter.orderCancelled'));
      home();
    },
    onError: fail,
    onSettled: refresh,
  });

  const askToCancel = () => {
    setDialog(null);
    Modal.confirm({
      title: t('waiter.cancelOrder'),
      content: t('waiter.cancelOrderHint'),
      okText: t('waiter.cancelOrder'),
      cancelText: t('app.back'),
      okButtonProps: { danger: true },
      onOk: () => cancelOrder.mutateAsync().catch(() => undefined),
    });
  };

  // The list must end above the bar, whose height depends on the screen width.
  const bar = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = useState(160);
  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setBarHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [closed]);

  const title = `${order.tableName ?? ''} · №${order.number}`;
  const backButton = (
    <Button size="large" icon={<ArrowLeftOutlined />} onClick={home} aria-label={t('app.back')} />
  );
  const lineProps = {
    canCancel: (item: Order['items'][number]) =>
      !closed && mayReduce && canCancelOrderItem(user, item),
    onCancel: (item: Order['items'][number]) => cancelItem.mutate(item._id),
    onServed: (item: Order['items'][number]) => served.mutate([item._id]),
    busy: cancelItem.isPending || served.isPending,
  };

  return (
    <div
      className={embedded ? 'floor-page floor-page--embedded' : 'floor-page'}
      style={{ paddingBottom: closed ? 24 : barHeight + 16 }}
    >
      {embedded ? (
        <Flex gap={12} align="center" className="floor-page-bar">
          {backButton}
          <Title level={3} className="floor-page-title">
            {title}
          </Title>
        </Flex>
      ) : (
        <StaffHeader title={title} extra={backButton} />
      )}

      <div className="floor-page-body">
        <Flex vertical gap={12}>
          <Text type="secondary">
            {[
              order.waiterName,
              t(`orderStatus.${order.status}`),
              formatElapsed(order.createdAt, now),
              order.guests ? `${t('waiter.guests')}: ${order.guests}` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>

          {order.status === 'PAID' && (
            <Alert type="success" showIcon title={t('waiter.alreadyPaid')} />
          )}
          {order.status === 'CANCELLED' && (
            <Alert
              type="info"
              showIcon
              title={t(order.mergedIntoOrderId ? 'waiter.mergedInto' : 'waiter.alreadyCancelled')}
              action={
                order.mergedIntoOrderId ? (
                  <Button onClick={() => navigate(orderPath(order.mergedIntoOrderId!, user))}>
                    {t('waiter.openOrder')}
                  </Button>
                ) : undefined
              }
            />
          )}
          {!closed && printed && (
            <Alert
              type={changedSince ? 'warning' : 'info'}
              showIcon
              title={
                changedSince
                  ? t('waiter.precheckOutdated')
                  : t('waiter.precheckAt', { time: formatTime(order.precheckPrintedAt) })
              }
            />
          )}
          {!closed && ready.length > 0 && (
            <Alert
              type="success"
              showIcon
              title={t('waiter.readyToServe', { count: ready.length })}
              description={ready.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(', ')}
              action={
                <Button
                  type="primary"
                  loading={served.isPending}
                  onClick={() => served.mutate(undefined)}
                >
                  {t('waiter.servedAll')}
                </Button>
              }
            />
          )}

          {closed ? (
            <>
              <OrderLines items={active} {...lineProps} />
              <BillTotals order={order} />
            </>
          ) : (
            <DishPicker
              hallId={order.hallId}
              disabled={false}
              counts={counts}
              onAdd={quick.add}
              onDetails={setProduct}
            />
          )}
        </Flex>
      </div>

      {!closed && (
        <div ref={bar} className="order-bar">
          <Button size="large" className="order-bar-wide" onClick={() => void openDialog('cart')}>
            {t('waiter.cart')} ({active.length}) · {formatMoney(due)}
          </Button>
          <Button
            type="primary"
            size="large"
            icon={<SendOutlined />}
            className="order-bar-main"
            disabled={!waiting}
            loading={send.isPending}
            onClick={() => send.mutate()}
          >
            {t('waiter.sendSuborder')}
            {waiting ? ` (${waiting})` : ''}
          </Button>
          <Button
            size="large"
            icon={<FileTextOutlined />}
            disabled={!mayPrint && !waiting}
            onClick={() => void openDialog('precheck')}
          >
            {t('waiter.precheck')}
          </Button>
          {hasPermission(user, 'PAYMENT_CREATE') && (
            <Button
              size="large"
              icon={<DollarOutlined />}
              disabled={!active.length}
              onClick={() => void openDialog('pay')}
            >
              {t('waiter.payAtTable')}
            </Button>
          )}
          <Button
            size="large"
            icon={<MoreOutlined />}
            aria-label={t('waiter.moreActions')}
            onClick={() => void openDialog('more')}
          />
        </div>
      )}

      <Drawer
        title={`${t('waiter.cart')} · ${title}`}
        open={dialog === 'cart'}
        onClose={() => setDialog(null)}
        size="min(520px, 100vw)"
      >
        {!active.length && <Empty description={t('waiter.emptyCart')} />}
        {fresh.length > 0 && (
          <>
            <Title level={5}>{t('waiter.newItems')}</Title>
            <OrderLines items={fresh} {...lineProps} />
            <Divider />
          </>
        )}
        {sent.length > 0 && (
          <>
            <Title level={5}>{t('waiter.sentItems')}</Title>
            <OrderLines items={sent} {...lineProps} />
            <Divider />
          </>
        )}
        {active.length > 0 && <BillTotals order={order} />}
      </Drawer>

      <Drawer
        title={t('waiter.moreActions')}
        open={dialog === 'more'}
        onClose={() => setDialog(null)}
        placement="bottom"
        size="auto"
      >
        <Flex vertical gap={10}>
          {hasPermission(user, 'ORDER_DISCOUNT') && (
            <Button
              size="large"
              block
              icon={<PercentageOutlined />}
              disabled={!active.length || !mayReduce}
              onClick={() => setDialog('discount')}
            >
              {t('waiter.discount')}
            </Button>
          )}
          {hasPermission(user, 'PAYMENT_CREATE') && (
            <Button size="large" block icon={<WalletOutlined />} onClick={() => setDialog('prepaid')}>
              {t('waiter.prepaid')}
            </Button>
          )}
          <Button
            size="large"
            block
            icon={<SwapOutlined />}
            disabled={!active.length}
            onClick={() => setDialog('transfer')}
          >
            {t('waiter.transfer')}
          </Button>
          {canCancelWholeOrder(user, order.items) && (
            <Button
              size="large"
              block
              danger
              icon={<StopOutlined />}
              disabled={!mayReduce}
              onClick={askToCancel}
            >
              {t('waiter.cancelOrder')}
            </Button>
          )}
          {!mayReduce && <Text type="secondary">{t('waiter.printedLocked')}</Text>}
        </Flex>
      </Drawer>

      <AddDishModal product={product} orderId={order._id} onClose={() => setProduct(null)} />
      <PrecheckModal
        open={dialog === 'precheck'}
        order={order}
        onClose={() => setDialog(null)}
      />
      <TakePaymentModal
        open={dialog === 'pay'}
        order={order}
        blocked={noShift ? t('cashier.noShift') : undefined}
        onClose={() => setDialog(null)}
        onPaid={home}
      />
      <ApplyDiscountModal
        open={dialog === 'discount'}
        order={order}
        onClose={() => setDialog(null)}
      />
      <SetPrepaidModal open={dialog === 'prepaid'} order={order} onClose={() => setDialog(null)} />
      <TransferModal
        open={dialog === 'transfer'}
        order={order}
        mayJoin={isElevatedFloor(user?.role)}
        onClose={() => setDialog(null)}
        onMoved={(movedId) => {
          void refresh();
          if (movedId !== order._id) navigate(orderPath(movedId, user), { replace: true });
        }}
      />
    </div>
  );
}
