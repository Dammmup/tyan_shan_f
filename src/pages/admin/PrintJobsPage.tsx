import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  Group,
  Loader,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { printJobsApi } from '../../api/endpoints';
import { formatDateTime } from '../../utils/time';
import type { PrintJob } from '../../types';

const STATUS_COLOR: Record<PrintJob['status'], string> = {
  PENDING: 'yellow',
  SENT: 'blue',
  PRINTED: 'teal',
  ACKED: 'teal',
  FAILED: 'red',
};

/**
 * Print jobs were invisible: a ticket that never reached the printer left no
 * trace in the UI and the retry endpoint had no way to be called. With one
 * printer for the whole cafe, that is the failure the staff hit first.
 */
export function PrintJobsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'FAILED' | 'PENDING'>('ALL');

  const jobsQuery = useQuery({
    queryKey: ['print-jobs', filter],
    queryFn: () => printJobsApi.list(filter === 'ALL' ? undefined : filter),
    refetchInterval: 15000,
  });

  const retry = useMutation({
    mutationFn: (id: string) => printJobsApi.retry(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['print-jobs'] }),
  });

  const rows = jobsQuery.data || [];

  return (
    <AdminPageFrame
      title={t('admin.printJobs')}
      hint={t('admin.printJobsHint')}
      actions={
        <SegmentedControl
          size="sm"
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          data={[
            { label: t('app.all'), value: 'ALL' },
            { label: 'FAILED', value: 'FAILED' },
            { label: 'PENDING', value: 'PENDING' },
          ]}
        />
      }
    >
      <Card padding={0} radius="md" withBorder bg="#faf7f1">
        <Table.ScrollContainer minWidth={320}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('admin.openedAt')}</Table.Th>
                <Table.Th>{t('app.menu')}</Table.Th>
                <Table.Th>{t('admin.printJobStatus')}</Table.Th>
                <Table.Th>{t('app.actions')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {jobsQuery.isLoading ? (
                <Table.Tr>
                  <Table.Td colSpan={4}>
                    <Loader size="sm" color="teal" />
                  </Table.Td>
                </Table.Tr>
              ) : rows.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={4}>
                    <Text c="dimmed">{t('admin.printJobEmpty')}</Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                rows.map((job) => (
                  <Table.Tr key={job._id}>
                    <Table.Td>{formatDateTime(job.createdAt)}</Table.Td>
                    <Table.Td>
                      <Stack gap={2}>
                        <Text size="sm">
                          {job.payload?.agent?.centerLabel || job.payload?.type || '—'}
                        </Text>
                        <Text size="xs" c="dimmed">
                          #{job.orderId.slice(-6).toUpperCase()}
                        </Text>
                      </Stack>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6} wrap="wrap">
                        <Badge size="sm" variant="light" color={STATUS_COLOR[job.status]}>
                          {job.status}
                        </Badge>
                        {job.attempts > 0 ? (
                          <Text size="xs" c="dimmed">
                            ×{job.attempts}
                          </Text>
                        ) : null}
                        {job.lastError ? (
                          <Text size="xs" c="red" lineClamp={2} maw={220}>
                            {job.lastError}
                          </Text>
                        ) : null}
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Button
                        size="xs"
                        variant="light"
                        color="teal"
                        loading={retry.isPending && retry.variables === job._id}
                        onClick={() => retry.mutate(job._id)}
                      >
                        {t('admin.printJobRetry')}
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default PrintJobsPage;
