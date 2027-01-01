import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Empty, Flex, Row, Spin, Tabs, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router-dom';
import { ordersApi, paymentsApi, shiftsApi } from '../../api/endpoints';
import { PaymentForm } from '../../components/PaymentForm';
import { ShiftBlockers } from '../../components/shift/ShiftBlockers';
import {
  CashMoveModal,
  CloseShiftModal,
  OpenShiftModal,
} from '../../components/shift/ShiftModals';
import { StaffHeader } from '../../components/StaffHeader';
import { useNow } from '../../hooks/useNow';
import { useAuthStore } from '../../stores/authStore';
import { apiMessage } from '../../utils/apiError';
import { isAdminEmbeddedFloor } from '../../utils/paths';
import { hasPermission } from '../../utils/roles';
import { OpenOrderCard } from './OpenOrderCard';
import { OpenOrdersList } from './OpenOrdersList';
import { PaidOrders } from './PaidOrders';

const { Title } = Typography;

/** In case an event gets lost: a dead connection shows itself this soon. */
const POLL_MS = 20_000;

type Dialog = 'open' | 'close' | 'cash-in' | 'cash-out';
const DIALOGS: Dialog[] = ['open', 'close', 'cash-in', 'cash-out'];

export function CashierPage() {
  const { t } = useTranslation();
  const embedded = isAdminEmbeddedFloor(useLocation().pathname);
  const user = useAuthStore((s) => s.user);
  const mayCount = hasPermission(user, 'SHIFT_CASH');
  const [params, setParams] = useSearchParams();
  const now = useNow();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [selectedId, setSelectedId] = useState(params.get('orderId'));
  const tab = params.get('tab') === 'paid' ? 'paid' : 'open';

  // The hub and the menu open this page right at a dialog.
  const action = params.get('action');
  useEffect(() => {
    if (!action) return;
    if (DIALOGS.includes(action as Dialog)) setDialog(action as Dialog);
    setParams(
      (current) => {
        current.delete('action');
        return current;
      },
      { replace: true },
    );
  }, [action, setParams]);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'open'],
    queryFn: ordersApi.listOpen,
    refetchInterval: POLL_MS,
  });
  const shiftQuery = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: shiftsApi.current,
    refetchInterval: POLL_MS,
  });
  const blockersQuery = useQuery({
    queryKey: ['shift', 'blockers'],
    queryFn: shiftsApi.closeBlockers,
    refetchInterval: POLL_MS,
  });

  const orders = ordersQuery.data ?? [];
  // Nothing is picked for the cashier: the wrong bill is one tap from paid.
  const selected = orders.find((o) => o._id === selectedId);
  const shift = shiftQuery.data;
  const shiftOpen = shift?.status === 'OPEN';
  const blockers = blockersQuery.data;
  const longShift =
    shiftOpen && now - new Date(shift.openedAt).getTime() > 23 * 60 * 60 * 1000;

  const xReport = useMutation({
    mutationFn: paymentsApi.xReport,
    onSuccess: (report) =>
      report.ok
        ? message.success(`${t('cashier.xReport')} ${report.reportNumber ?? ''}`)
        : message.error(report.error || t('app.error'), 6),
    onError: (error) => message.error(apiMessage(error), 6),
  });

  const selectOrder = (orderId: string) => {
    setSelectedId(orderId);
    setParams({}, { replace: true });
  };

  const shiftButton = shiftQuery.isSuccess && (
    <Button
      size="large"
      type={shiftOpen ? 'default' : 'primary'}
      onClick={() => setDialog(shiftOpen ? 'close' : 'open')}
    >
      {t(shiftOpen ? 'cashier.closeShift' : 'cashier.openShift')}
    </Button>
  );
  const moreButtons = shiftOpen && (
    <>
      {mayCount && (
        <>
          <Button size="large" onClick={() => setDialog('cash-in')}>
            {t('cashier.cashIn')}
          </Button>
          <Button size="large" onClick={() => setDialog('cash-out')}>
            {t('cashier.cashOut')}
          </Button>
        </>
      )}
      <Button size="large" loading={xReport.isPending} onClick={() => xReport.mutate()}>
        {t('cashier.xReport')}
      </Button>
    </>
  );

  return (
    <div className={embedded ? 'floor-page floor-page--embedded' : 'floor-page'}>
      {embedded ? (
        <Flex gap={8} wrap="wrap" align="center" className="floor-page-bar">
          <Title level={3} className="floor-page-title">
            {t('cashier.title')}
          </Title>
          {shiftButton}
          {moreButtons}
        </Flex>
      ) : (
        <StaffHeader title={t('cashier.title')} extra={shiftButton} menuExtra={moreButtons} />
      )}

      <div className="floor-page-body">
        {shiftQuery.isSuccess && !shiftOpen && (
          <Alert type="warning" showIcon title={t('cashier.noShift')} style={{ marginBottom: 16 }} />
        )}
        {longShift && (
          <Alert type="warning" showIcon title={t('cashier.longShift')} style={{ marginBottom: 16 }} />
        )}
        {shiftOpen && blockers && <ShiftBlockers blockers={blockers} onOpenOrder={selectOrder} />}

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={tab === 'paid' ? 24 : 10}>
            <Card>
              <Tabs
                activeKey={tab}
                onChange={(key) =>
                  setParams(key === 'paid' ? { tab: 'paid' } : {}, { replace: true })
                }
                items={[
                  {
                    key: 'open',
                    label: `${t('cashier.openOrders')} (${orders.length})`,
                    children: ordersQuery.isLoading ? (
                      <Spin />
                    ) : (
                      <OpenOrdersList
                        orders={orders}
                        selectedId={selected?._id}
                        onSelect={setSelectedId}
                      />
                    ),
                  },
                  { key: 'paid', label: t('cashier.paidToday'), children: <PaidOrders /> },
                ]}
              />
            </Card>
          </Col>

          {tab === 'open' && (
            <Col xs={24} lg={14}>
              <Card title={t('cashier.paymentForm')}>
                {selected ? (
                  <OpenOrderCard order={selected}>
                    <PaymentForm
                      order={selected}
                      confirm
                      blocked={shiftOpen ? undefined : t('cashier.noShift')}
                      onPaid={() => setSelectedId(null)}
                    />
                  </OpenOrderCard>
                ) : (
                  <Empty description={t('cashier.selectOrder')} />
                )}
              </Card>
            </Col>
          )}
        </Row>
      </div>

      <OpenShiftModal open={dialog === 'open'} onClose={() => setDialog(null)} />
      {shift && (
        <>
          <CloseShiftModal
            open={dialog === 'close'}
            shift={shift}
            blockers={blockers}
            onClose={() => setDialog(null)}
          />
          <CashMoveModal
            open={dialog === 'cash-in' || dialog === 'cash-out'}
            type={dialog === 'cash-out' ? 'CASH_OUT' : 'CASH_IN'}
            shift={shift}
            onClose={() => setDialog(null)}
          />
        </>
      )}
    </div>
  );
}
