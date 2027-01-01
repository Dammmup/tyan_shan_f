import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Checkbox, Flex, Input, Modal, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { shiftsApi } from '../../api/endpoints';
import type { Shift, ShiftCloseBlockers } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney, tengeToTiyns } from '../../utils/money';
import { newRequestId } from '../../utils/requestId';
import { MoneyInput } from '../MoneyInput';
import { DrawerBreakdown } from './DrawerBreakdown';

const { Text } = Typography;

type ModalProps = { open: boolean; onClose: () => void };

function useShiftChanged() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      ['shift', 'shifts', 'fiscal', 'dashboard', 'reports'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
}

export function OpenShiftModal({ open, onClose }: ModalProps) {
  const { t } = useTranslation();
  const changed = useShiftChanged();
  const [tenge, setTenge] = useState<number | null>(null);
  useEffect(() => {
    if (open) setTenge(null);
  }, [open]);

  const save = useMutation({
    mutationFn: () => shiftsApi.open(tengeToTiyns(tenge ?? 0)),
    onSuccess: () => {
      message.success(t('cashier.shiftOpened'));
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: changed,
  });

  return (
    <Modal
      open={open}
      title={t('cashier.openShift')}
      okText={t('cashier.openShift')}
      onCancel={onClose}
      onOk={() => save.mutate()}
      confirmLoading={save.isPending}
      okButtonProps={{ disabled: tenge === null }}
    >
      <label>
        <Text>{t('cashier.openingCashNow')}</Text>
        <MoneyInput value={tenge} onChange={setTenge} placeholder="0" autoFocus />
      </label>
    </Modal>
  );
}

interface CloseProps extends ModalProps {
  shift: Shift;
  blockers?: ShiftCloseBlockers;
}

/** Count the drawer and close. Everything worth a second thought is asked here. */
export function CloseShiftModal({ open, onClose, shift, blockers }: CloseProps) {
  const { t } = useTranslation();
  const changed = useShiftChanged();
  const [tenge, setTenge] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [seatedOk, setSeatedOk] = useState(false);
  const [unsentOk, setUnsentOk] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTenge(null);
    setNote('');
    setSeatedOk(false);
    setUnsentOk(false);
  }, [open]);

  const seated = blockers?.openOrders ?? [];
  const unsent = blockers?.unsentReceipts ?? [];
  const unpaid = blockers?.pendingOrders ?? [];
  const expected = blockers?.drawer?.expectedTiyns;
  const missing =
    tenge === null || expected === undefined ? 0 : expected - tengeToTiyns(tenge);

  const save = useMutation({
    mutationFn: () =>
      shiftsApi.close(shift._id, {
        actualCashTiyns: tengeToTiyns(tenge ?? 0),
        closeNote: note.trim() || undefined,
        ...(seatedOk ? { confirmOpenOrders: true } : {}),
        ...(unsentOk ? { forceWithoutZReport: true } : {}),
      }),
    onSuccess: (closed) => {
      const gap = closed.discrepancyTiyns ?? 0;
      const drawer = gap
        ? t(gap > 0 ? 'cashier.shortage' : 'cashier.surplus', {
            amount: formatMoney(Math.abs(gap)),
          })
        : t('cashier.drawerMatches');
      const zReport = closed.fiscalZReportNumber
        ? t('cashier.zReportDone', { number: closed.fiscalZReportNumber })
        : closed.fiscalStatus === 'PENDING'
          ? t('cashier.zReportLater')
          : closed.fiscalStatus === 'ERROR'
            ? `${t('cashier.zReportFailed')}: ${closed.fiscalError ?? ''}`
            : '';
      message.success([t('cashier.shiftClosed'), drawer, zReport].filter(Boolean).join('. '), 8);
      onClose();
    },
    // The refusal names what is in the way; fresh data shows its checkbox.
    onError: (error) => message.error(apiMessage(error), 8),
    onSettled: changed,
  });

  const ready =
    tenge !== null &&
    !unpaid.length &&
    (!seated.length || seatedOk) &&
    (!unsent.length || unsentOk);

  return (
    <Modal
      open={open}
      title={t('cashier.closeShift')}
      okText={t('cashier.closeShift')}
      onCancel={onClose}
      onOk={() => save.mutate()}
      confirmLoading={save.isPending}
      okButtonProps={{ disabled: !ready }}
    >
      <Flex vertical gap={14}>
        {unpaid.length > 0 && (
          <Alert
            type="error"
            showIcon
            title={t('cashier.closeBlocked')}
            description={`${t('cashier.pendingSettlement')}: ${unpaid.map((o) => o.tableName).join(', ')}`}
          />
        )}
        {blockers?.drawer && <DrawerBreakdown drawer={blockers.drawer} />}
        <label>
          <Text>{t('cashier.closingCash')}</Text>
          <MoneyInput value={tenge} onChange={setTenge} autoFocus />
        </label>
        {tenge !== null && expected !== undefined && (
          <Alert
            type={missing === 0 ? 'success' : 'warning'}
            showIcon
            title={
              missing === 0
                ? t('cashier.drawerMatches')
                : t(missing > 0 ? 'cashier.shortage' : 'cashier.surplus', {
                    amount: formatMoney(Math.abs(missing)),
                  })
            }
          />
        )}
        <Input
          placeholder={t('cashier.closeNote')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          size="large"
        />
        {seated.length > 0 && (
          <Checkbox checked={seatedOk} onChange={(e) => setSeatedOk(e.target.checked)}>
            {t('cashier.closeWithGuests', { tables: seated.map((o) => o.tableName).join(', ') })}
          </Checkbox>
        )}
        {unsent.length > 0 && (
          <Checkbox checked={unsentOk} onChange={(e) => setUnsentOk(e.target.checked)}>
            {t('cashier.closeWithUnsent', { count: unsent.length })}
          </Checkbox>
        )}
      </Flex>
    </Modal>
  );
}

interface CashProps extends ModalProps {
  type: 'CASH_IN' | 'CASH_OUT';
  shift: Shift;
}

export function CashMoveModal({ open, onClose, type, shift }: CashProps) {
  const { t } = useTranslation();
  const changed = useShiftChanged();
  const [tenge, setTenge] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  // One id per opened dialog: pressing again after a lost answer is safe.
  const requestId = useRef('');

  useEffect(() => {
    if (!open) return;
    requestId.current = newRequestId();
    setTenge(null);
    setReason('');
  }, [open]);

  const save = useMutation({
    mutationFn: () =>
      shiftsApi.cash(shift._id, {
        type,
        amountTiyns: tengeToTiyns(tenge ?? 0),
        reason: reason.trim() || undefined,
        clientRequestId: requestId.current,
      }),
    onSuccess: () => {
      message.success(t('app.success'));
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: changed,
  });

  return (
    <Modal
      open={open}
      title={t(type === 'CASH_IN' ? 'cashier.cashIn' : 'cashier.cashOut')}
      okText={t(type === 'CASH_IN' ? 'cashier.cashIn' : 'cashier.cashOut')}
      cancelText={t('app.cancel')}
      onCancel={onClose}
      onOk={() => save.mutate()}
      confirmLoading={save.isPending}
      okButtonProps={{ disabled: !tenge }}
    >
      <Flex vertical gap={12}>
        <label>
          <Text>{t('payment.amount')}</Text>
          <MoneyInput value={tenge} onChange={setTenge} autoFocus />
        </label>
        <Input
          placeholder={t('cashier.cashComment')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          size="large"
        />
      </Flex>
    </Modal>
  );
}
