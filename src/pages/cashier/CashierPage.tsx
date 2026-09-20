import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Radio,
  Row,
  Space,
  Spin,
  Tabs,
  Typography,
  message,
} from 'antd';
import { PercentageOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useLocation } from 'react-router-dom';
import { ApplyDiscountModal } from '../../components/ApplyDiscountModal';
import { SetPrepaidModal } from '../../components/SetPrepaidModal';
import { StaffHeader } from '../../components/StaffHeader';
import { ordersApi, paymentsApi, reportsApi, shiftsApi } from '../../api/endpoints';
import { apiMessage } from '../../utils/apiError';
import { ShiftCloseChecklist } from '../../components/ShiftCloseChecklist';
import { formatMoney, orderDueTiyns, tengeToTiyns, tiynsToTenge } from '../../utils/money';
import { formatDateTime, formatElapsed } from '../../utils/time';
import { canApplyDiscount } from '../../utils/roles';
import { isAdminEmbeddedFloor } from '../../utils/paths';
import { useAuthStore } from '../../stores/authStore';
import type { Order, PaymentMethod } from '../../types';

const { Text, Title } = Typography;

export function CashierPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const embedded = isAdminEmbeddedFloor(location.pathname);
  const allowDiscount = canApplyDiscount(user);
  const [params] = useSearchParams();
  const [listTab, setListTab] = useState<'open' | 'paid'>(
    params.get('tab') === 'paid' ? 'paid' : 'open',
  );
  const [selectedId, setSelectedId] = useState<string | undefined>(params.get('orderId') || undefined);
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [receivedTenge, setReceivedTenge] = useState<number>(0);
  const [cashPartTenge, setCashPartTenge] = useState<number>(0);
  const [cardPartTenge, setCardPartTenge] = useState<number>(0);
  const [shiftModal, setShiftModal] = useState<'open' | 'close' | null>(null);
  const [cashModal, setCashModal] = useState<'in' | 'out' | null>(null);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [prepaidOpen, setPrepaidOpen] = useState(false);
  const [cashAmount, setCashAmount] = useState(0);
  const [cashComment, setCashComment] = useState('');

  useEffect(() => {
    const tab = params.get('tab');
    if (tab === 'paid') setListTab('paid');
    if (tab === 'open') setListTab('open');
    const action = params.get('action');
    if (action === 'open') {
      setCashAmount(0);
      setShiftModal('open');
    } else if (action === 'close') {
      setCashAmount(0);
      setShiftModal('close');
    } else if (action === 'cash-in') {
      setCashAmount(0);
      setCashComment('');
      setCashModal('in');
    } else if (action === 'cash-out') {
      setCashAmount(0);
      setCashComment('');
      setCashModal('out');
    }
  }, [params]);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'open'],
    queryFn: () => ordersApi.list({ open: true }),
  });

  const paidTodayQuery = useQuery({
    queryKey: ['dashboard', 'cashier-paid'],
    queryFn: () => reportsApi.dashboard(),
    refetchInterval: 20000,
  });

  const shiftQuery = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: shiftsApi.current,
  });

  // What stands in the way of closing right now: tables with a printed bill and
  // no payment, plus any check the OFD has not accepted.
  const blockersQuery = useQuery({
    queryKey: ['shift', 'close-blockers'],
    queryFn: shiftsApi.closeBlockers,
    refetchInterval: 30000,
  });
  const blockers = blockersQuery.data;
  const [forceClose, setForceClose] = useState(false);
  const [closeNote, setCloseNote] = useState('');

  const selected: Order | undefined = useMemo(
    () => (ordersQuery.data || []).find((o) => o._id === selectedId) || ordersQuery.data?.[0],
    [ordersQuery.data, selectedId],
  );

  useEffect(() => {
    if (selected) {
      setSelectedId(selected._id);
      const tenge = tiynsToTenge(orderDueTiyns(selected));
      setReceivedTenge(tenge);
      setCashPartTenge(Math.floor(tenge / 2));
      setCardPartTenge(tenge - Math.floor(tenge / 2));
    }
  }, [selected?._id, selected?.totalTiyns, selected?.prepaidTiyns]);

  const dueTiyns = selected ? orderDueTiyns(selected) : 0;

  const payMutation = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error('no order');
      if (method === 'CASH') {
        const received = tengeToTiyns(receivedTenge);
        return paymentsApi.create({
          orderId: selected._id,
          method: 'CASH',
          amountTiyns: dueTiyns,
          // Sent through so the change is recorded against the shift instead of
          // living only on this screen.
          receivedCashTiyns: received >= dueTiyns ? received : dueTiyns,
        });
      }
      if (method === 'CARD') {
        return paymentsApi.create({
          orderId: selected._id,
          method: 'CARD',
          amountTiyns: dueTiyns,
        });
      }
      return paymentsApi.create({
        orderId: selected._id,
        method: 'SPLIT',
        amountTiyns: dueTiyns,
        splits: [
          { method: 'CASH', amountTiyns: tengeToTiyns(cashPartTenge) },
          { method: 'CARD', amountTiyns: tengeToTiyns(cardPartTenge) },
        ],
      });
    },
    onSuccess: async (res) => {
      const payment = (res as {
        payment?: { fiscalReceiptNo?: string; fiscalStatus?: string; fiscalError?: string };
      })?.payment;
      // A check the OFD rejected still took the guest's money, so say so loudly
      // rather than reporting a plain success.
      if (payment?.fiscalStatus === 'ERROR') {
        message.error(`${t('cashier.unsentReceipts')}: ${payment.fiscalError || ''}`);
      } else {
        message.success(
          payment?.fiscalReceiptNo
            ? `${t('app.success')} · ${t('cashier.fiscalReceipt')}: ${payment.fiscalReceiptNo}`
            : t('app.success'),
        );
      }
      setListTab('paid');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shift'] }),
        queryClient.invalidateQueries({ queryKey: ['fiscal'] }),
      ]);
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const openShift = useMutation({
    mutationFn: () => shiftsApi.open(tengeToTiyns(cashAmount)),
    onSuccess: async () => {
      message.success(t('app.success'));
      setShiftModal(null);
      await queryClient.invalidateQueries({ queryKey: ['shift'] });
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const closeShift = useMutation({
    mutationFn: () =>
      shiftsApi.close(tengeToTiyns(cashAmount), {
        closeNote: closeNote || undefined,
        forceWithoutZReport: forceClose,
      }),
    onSuccess: async (shift) => {
      const z = shift.fiscalZReportNumber
        ? ` · ${t('cashier.zReportDone', { number: shift.fiscalZReportNumber })}`
        : shift.fiscalError
          ? ` · ${t('cashier.zReportFailed')}`
          : '';
      message.success(
        `${t('cashier.discrepancy')}: ${formatMoney(shift.discrepancyTiyns || 0)}${z}`,
      );
      setShiftModal(null);
      setForceClose(false);
      setCloseNote('');
      await queryClient.invalidateQueries({ queryKey: ['shift'] });
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const xReport = useMutation({
    mutationFn: () => paymentsApi.xReport(),
    onSuccess: (res) =>
      res.ok
        ? message.success(
            res.skipped ? t('app.success') : `${t('cashier.xReport')} ${res.reportNumber ?? ''}`,
          )
        : message.error(res.error || t('app.error')),
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const retryFiscal = useMutation({
    mutationFn: (paymentId: string) => paymentsApi.retryFiscal(paymentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['shift', 'close-blockers'] });
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const cashMove = useMutation({
    mutationFn: async () => {
      const tiyns = tengeToTiyns(cashAmount);
      if (cashModal === 'in') return shiftsApi.cashIn(tiyns, cashComment || undefined);
      return shiftsApi.cashOut(tiyns, cashComment || undefined);
    },
    onSuccess: async () => {
      message.success(t('app.success'));
      setCashModal(null);
      setCashAmount(0);
      setCashComment('');
      await queryClient.invalidateQueries({ queryKey: ['shift'] });
    },
    onError: (err) => message.error(apiMessage(err, t('app.error'))),
  });

  const changeTiyns =
    selected && method === 'CASH'
      ? Math.max(0, tengeToTiyns(receivedTenge) - dueTiyns)
      : 0;

  // The parts of a split have to add up to the amount being settled, so say so
  // here rather than letting the server reject the payment.
  const splitTotalTiyns = tengeToTiyns(cashPartTenge) + tengeToTiyns(cardPartTenge);
  const splitMismatch = method === 'SPLIT' && splitTotalTiyns !== dueTiyns;

  const shift = shiftQuery.data;
  const shiftOpen = Boolean(shift && shift.status === 'OPEN');

  // One definition of the shift controls, rendered in both the standalone and
  // the admin-embedded header instead of being duplicated. Opening and closing
  // the shift stay on the bar; drawer moves and the X-report are secondary and
  // fold into the header menu on a phone.
  const primaryShiftAction = !shiftOpen ? (
    <Button
      size="large"
      type="primary"
      onClick={() => {
        setCashAmount(0);
        setShiftModal('open');
      }}
    >
      {t('cashier.openShift')}
    </Button>
  ) : (
    <Button
      size="large"
      danger={blockers ? !blockers.canClose : false}
      onClick={() => {
        setCashAmount(0);
        setShiftModal('close');
      }}
    >
      {t('cashier.closeShift')}
    </Button>
  );

  const secondaryShiftActions = shiftOpen ? (
    <>
      <Button
        size="large"
        onClick={() => {
          setCashAmount(0);
          setCashComment('');
          setCashModal('in');
        }}
      >
        {t('cashier.cashIn')}
      </Button>
      <Button
        size="large"
        onClick={() => {
          setCashAmount(0);
          setCashComment('');
          setCashModal('out');
        }}
      >
        {t('cashier.cashOut')}
      </Button>
      <Button size="large" loading={xReport.isPending} onClick={() => xReport.mutate()}>
        {t('cashier.xReport')}
      </Button>
    </>
  ) : null;

  return (
    <div style={{ minHeight: embedded ? undefined : '100vh', background: '#ebe4d8' }}>
      {!embedded && (
        <StaffHeader
          title={t('cashier.title')}
          extra={primaryShiftAction}
          menuExtra={secondaryShiftActions}
        />
      )}
      {embedded && (
        <Space wrap style={{ marginBottom: 12 }}>
          <Title level={3} style={{ margin: 0, fontFamily: 'Fraunces, serif', color: 'var(--brand, #143d34)', marginRight: 12 }}>
            {t('cashier.title')}
          </Title>
          {primaryShiftAction}
          {secondaryShiftActions}
        </Space>
      )}

      <div style={{ padding: 16 }}>
        {!shiftOpen && (
          <Alert type="warning" showIcon title={t('cashier.noShift')} style={{ marginBottom: 16 }} />
        )}

        {shiftOpen && blockers && !blockers.canClose && (
          <div style={{ marginBottom: 16 }}>
            <ShiftCloseChecklist
              blockers={blockers}
              onOpenOrder={(orderId) => {
                setSelectedId(orderId);
                setListTab('open');
              }}
              onRetryFiscal={(paymentId) => retryFiscal.mutate(paymentId)}
              retrying={retryFiscal.isPending}
            />
          </div>
        )}

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={10}>
            <Card>
              <Tabs
                activeKey={listTab}
                onChange={(k) => setListTab(k as 'open' | 'paid')}
                items={[
                  {
                    key: 'open',
                    label: t('cashier.openOrders'),
                    children: ordersQuery.isLoading ? (
                      <Spin />
                    ) : (
                      <List
                        dataSource={ordersQuery.data || []}
                        locale={{ emptyText: t('app.empty') }}
                        renderItem={(order) => (
                          <List.Item
                            onClick={() => setSelectedId(order._id)}
                            style={{
                              cursor: 'pointer',
                              background:
                                selectedId === order._id ? 'rgba(31,111,91,0.1)' : undefined,
                              borderRadius: 8,
                              padding: 12,
                            }}
                          >
                            <List.Item.Meta
                              title={`#${order.number ?? order._id.slice(-4)} · ${order.tableName || ''}`}
                              description={
                                <>
                                  {t(`orderStatus.${order.status}`)}
                                  {order.createdAt
                                    ? ` · ${formatDateTime(order.createdAt)} (${formatElapsed(order.createdAt)})`
                                    : ''}
                                </>
                              }
                            />
                            <Text strong>{formatMoney(order.totalTiyns)}</Text>
                          </List.Item>
                        )}
                      />
                    ),
                  },
                  {
                    key: 'paid',
                    label: t('cashier.paidToday'),
                    children: paidTodayQuery.isLoading ? (
                      <Spin />
                    ) : (
                      <List
                        dataSource={paidTodayQuery.data?.paidOrders || []}
                        locale={{ emptyText: t('app.empty') }}
                        renderItem={(order) => (
                          <List.Item style={{ padding: 12 }}>
                            <List.Item.Meta
                              title={`#${order.number ?? order._id.slice(-4)} · ${order.tableName || ''}`}
                              description={
                                order.paidAt
                                  ? `${t('orderStatus.PAID')} · ${formatDateTime(order.paidAt)}`
                                  : t('orderStatus.PAID')
                              }
                            />
                            <Text strong>{formatMoney(order.totalTiyns)}</Text>
                          </List.Item>
                        )}
                      />
                    ),
                  },
                ]}
              />
            </Card>
          </Col>

          <Col xs={24} lg={14}>
            <Card title={t('cashier.paymentForm')}>
              {listTab === 'paid' ? (
                <Text type="secondary">{t('cashier.paidTodayHint')}</Text>
              ) : !selected ? (
                <Text type="secondary">{t('cashier.selectOrder')}</Text>
              ) : (
                <>
                  <Title level={3} style={{ marginTop: 0, fontFamily: 'Fraunces, serif' }}>
                    {t('waiter.due')}: {formatMoney(dueTiyns)}
                  </Title>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                    {t('payment.total')}: {formatMoney(selected.totalTiyns)}
                    {(selected.prepaidTiyns || 0) > 0
                      ? ` · ${t('waiter.prepaid')}: −${formatMoney(selected.prepaidTiyns || 0)}`
                      : ''}
                    {' · '}
                    {t('waiter.service')}: {formatMoney(selected.serviceChargeTiyns || 0)}
                  </Text>
                  <Space wrap style={{ marginBottom: 16 }}>
                    {allowDiscount && (
                      <Button
                        icon={<PercentageOutlined />}
                        onClick={() => setDiscountOpen(true)}
                      >
                        {t('waiter.applyDiscount')}
                      </Button>
                    )}
                    <Button onClick={() => setPrepaidOpen(true)}>
                      {t('waiter.prepaid')}
                    </Button>
                  </Space>
                  <Radio.Group
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    optionType="button"
                    buttonStyle="solid"
                    size="large"
                    style={{ marginBottom: 16, display: 'block' }}
                    options={[
                      { value: 'CASH', label: t('payment.CASH') },
                      { value: 'CARD', label: t('payment.CARD') },
                      { value: 'SPLIT', label: t('payment.SPLIT') },
                    ]}
                  />

                  {method === 'CASH' && (
                    <Form layout="vertical">
                      <Form.Item label={t('payment.received')}>
                        <InputNumber
                          min={0}
                          value={receivedTenge}
                          onChange={(v) => setReceivedTenge(Number(v) || 0)}
                          size="large"
                          style={{ width: '100%' }}
                          addonAfter="₸"
                        />
                      </Form.Item>
                      <Alert
                        type="info"
                        title={`${t('payment.change')}: ${formatMoney(changeTiyns)}`}
                      />
                    </Form>
                  )}

                  {method === 'SPLIT' && (
                    <Form layout="vertical">
                      <Form.Item label={t('payment.cashPart')}>
                        <InputNumber
                          min={0}
                          value={cashPartTenge}
                          onChange={(v) => setCashPartTenge(Number(v) || 0)}
                          size="large"
                          style={{ width: '100%' }}
                          addonAfter="₸"
                        />
                      </Form.Item>
                      <Form.Item label={t('payment.cardPart')}>
                        <InputNumber
                          min={0}
                          value={cardPartTenge}
                          onChange={(v) => setCardPartTenge(Number(v) || 0)}
                          size="large"
                          style={{ width: '100%' }}
                          addonAfter="₸"
                        />
                      </Form.Item>
                      {splitMismatch && (
                        <Alert
                          type="warning"
                          showIcon
                          title={`${formatMoney(splitTotalTiyns)} ≠ ${formatMoney(dueTiyns)}`}
                        />
                      )}
                    </Form>
                  )}

                  <Divider />
                  <Button
                    type="primary"
                    size="large"
                    block
                    style={{ height: 52 }}
                    disabled={!shiftOpen || splitMismatch}
                    loading={payMutation.isPending}
                    onClick={() => payMutation.mutate()}
                  >
                    {t('payment.pay')}
                  </Button>
                </>
              )}
            </Card>
          </Col>
        </Row>
      </div>

      <Modal
        open={shiftModal !== null}
        title={shiftModal === 'open' ? t('cashier.openShift') : t('cashier.closeShift')}
        onCancel={() => setShiftModal(null)}
        onOk={() => {
          if (shiftModal === 'open') openShift.mutate();
          else closeShift.mutate();
        }}
        confirmLoading={openShift.isPending || closeShift.isPending}
      >
        <Form layout="vertical">
          <Form.Item
            label={shiftModal === 'open' ? t('cashier.openingCash') : t('cashier.closingCash')}
          >
            <InputNumber
              min={0}
              value={cashAmount}
              onChange={(v) => setCashAmount(Number(v) || 0)}
              size="large"
              style={{ width: '100%' }}
              addonAfter="₸"
            />
          </Form.Item>
          {shiftModal === 'close' && (
            <>
              {shift?.expectedCashTiyns != null && (
                <Alert
                  type="info"
                  title={`${t('cashier.expected')}: ${formatMoney(shift.expectedCashTiyns)}`}
                  style={{ marginBottom: 12 }}
                />
              )}
              {blockers?.canClose && (
                <Alert
                  type="success"
                  showIcon
                  title={t('cashier.readyToClose')}
                  style={{ marginBottom: 12 }}
                />
              )}
              <Form.Item label={t('cashier.closeNote')}>
                <Input
                  value={closeNote}
                  onChange={(e) => setCloseNote(e.target.value)}
                  size="large"
                />
              </Form.Item>
              {/* Last resort when the OFD is unreachable at closing time: the
                  POS shift closes, the fiscal one stays open and must be closed
                  in the provider's cabinet. */}
              <Checkbox
                checked={forceClose}
                onChange={(e) => setForceClose(e.target.checked)}
              >
                {t('cashier.forceClose')}
              </Checkbox>
              {forceClose && (
                <Alert
                  type="warning"
                  showIcon
                  style={{ marginTop: 8 }}
                  title={t('cashier.forceCloseHint')}
                />
              )}
            </>
          )}
        </Form>
      </Modal>

      <Modal
        open={cashModal !== null}
        title={cashModal === 'in' ? t('cashier.cashIn') : t('cashier.cashOut')}
        onCancel={() => setCashModal(null)}
        onOk={() => cashMove.mutate()}
        confirmLoading={cashMove.isPending}
        okButtonProps={{ disabled: cashAmount <= 0 }}
      >
        <Form layout="vertical">
          <Form.Item label={t('payment.amount')}>
            <InputNumber
              min={0}
              value={cashAmount}
              onChange={(v) => setCashAmount(Number(v) || 0)}
              size="large"
              style={{ width: '100%' }}
              addonAfter="₸"
            />
          </Form.Item>
          <Form.Item label={t('cashier.cashComment')}>
            <Input
              value={cashComment}
              onChange={(e) => setCashComment(e.target.value)}
              size="large"
            />
          </Form.Item>
        </Form>
      </Modal>

      {selected && (
        <ApplyDiscountModal
          open={discountOpen}
          orderId={selected._id}
          onClose={() => setDiscountOpen(false)}
        />
      )}
      {selected && (
        <SetPrepaidModal
          open={prepaidOpen}
          order={selected}
          onClose={() => setPrepaidOpen(false)}
        />
      )}
    </div>
  );
}
