import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Flex, Tag, Typography, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { paymentsApi } from '../../api/endpoints';
import type { UnsentReceipt } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/money';
import { formatDateTime } from '../../utils/time';

const { Text } = Typography;

/**
 * Documents the OFD has not accepted. Waiting ones go out by themselves once
 * there is a connection; rejected ones need someone to look and press again.
 */
export function UnsentReceipts({ receipts }: { receipts: UnsentReceipt[] }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const rejected = receipts.filter((r) => r.status === 'ERROR');

  const retry = useMutation({
    mutationFn: paymentsApi.retryAllFiscal,
    onSuccess: (left) =>
      left.length
        ? message.warning(t('fiscal.stillUnsent', { count: left.length }))
        : message.success(t('fiscal.allSent')),
    onError: (error) => message.error(apiMessage(error), 6),
    onSettled: () =>
      Promise.all(
        ['shift', 'fiscal'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });

  return (
    <Flex vertical gap={8}>
      <Text type="secondary">
        {rejected.length ? t('fiscal.rejectedHint') : t('fiscal.waitingHint')}
      </Text>
      {receipts.slice(0, 20).map((r) => (
        <Flex key={r.id} vertical gap={2}>
          <Flex gap={8} align="center" wrap="wrap">
            <Text strong>{t(`fiscal.type.${r.type}`)}</Text>
            {r.amountTiyns > 0 && <Text>{formatMoney(r.amountTiyns)}</Text>}
            <Text type="secondary">{formatDateTime(r.createdAt)}</Text>
            <Tag color={r.status === 'ERROR' ? 'red' : 'gold'} style={{ margin: 0 }}>
              {t(`fiscal.status.${r.status}`)}
            </Tag>
          </Flex>
          {r.error && <Text type="secondary">{r.error}</Text>}
        </Flex>
      ))}
      <Button loading={retry.isPending} onClick={() => retry.mutate()} style={{ alignSelf: 'start' }}>
        {t('cashier.retryFiscal')}
      </Button>
    </Flex>
  );
}
