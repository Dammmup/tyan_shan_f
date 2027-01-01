import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Group, Loader, SegmentedControl, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { printJobsApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import type { PrintJob } from '../../types';
import { showDone, showError } from '../../utils/adminNotice';
import { formatDateTime } from '../../utils/time';

const STATUS_COLOR: Record<PrintJob['status'], string> = {
  PENDING: 'orange',
  SENT: 'blue',
  PRINTED: 'teal',
  ACKED: 'teal',
  FAILED: 'red',
};

/** Every slip sent to a printer, and a way to print again what did not come out. */
export function PrintJobsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'FAILED' | 'PENDING'>('ALL');

  const jobs = useQuery({
    queryKey: ['printer', 'jobs', filter],
    queryFn: () => printJobsApi.list(filter === 'ALL' ? undefined : filter),
  });
  const retry = useMutation({
    mutationFn: (id: string) => printJobsApi.retry(id),
    onSuccess: () => showDone(t('printers.sentAgain')),
    onError: showError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['printer'] }),
  });

  return (
    <AdminPageFrame
      title={t('admin.printJobs')}
      hint={t('admin.printJobsHint')}
      actions={
        <SegmentedControl
         
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          data={[
            { label: t('app.all'), value: 'ALL' },
            { label: t('printStatus.FAILED'), value: 'FAILED' },
            { label: t('printStatus.PENDING'), value: 'PENDING' },
          ]}
        />
      }
    >
      {jobs.isLoading && <Loader color="teal" />}
      {jobs.data?.length === 0 && <Text c="#55625b">{t('admin.printJobEmpty')}</Text>}
      {(jobs.data ?? []).map((job) => (
        <Card key={job._id} withBorder radius="md" bg="#faf7f1" padding="sm">
          <Group justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text fw={600}>
                {job.payload?.agent?.centerLabel || t('printers.slip')} · №
                {job.orderId.slice(-6).toUpperCase()}
              </Text>
              <Group gap={8}>
                <Text size="sm" c="#55625b">
                  {formatDateTime(job.createdAt)}
                </Text>
                <Badge variant="light" color={STATUS_COLOR[job.status]}>
                  {t(`printStatus.${job.status}`)}
                </Badge>
              </Group>
              {job.status === 'FAILED' && job.lastError && (
                <Text size="sm" c="#a52a2a">
                  {job.lastError}
                </Text>
              )}
            </div>
            <Button
              variant="light"
              loading={retry.isPending && retry.variables === job._id}
              onClick={() => retry.mutate(job._id)}
            >
              {t('admin.printJobRetry')}
            </Button>
          </Group>
        </Card>
      ))}
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default PrintJobsPage;
