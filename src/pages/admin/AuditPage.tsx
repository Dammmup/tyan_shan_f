import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Loader, Select, Table, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { auditApi, usersApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { useAuthStore } from '../../stores/authStore';
import { AUDIT_TOPICS, auditDetails, type AuditTopic } from '../../utils/auditText';
import { hasPermission } from '../../utils/roles';
import { formatDateTime } from '../../utils/time';

const PAGE = 50;

export function AuditPage() {
  const { t } = useTranslation();
  const me = useAuthStore((s) => s.user);
  const [topic, setTopic] = useState<AuditTopic | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.list,
    enabled: hasPermission(me, 'USER_MANAGE'),
  });
  const log = useInfiniteQuery({
    queryKey: ['audit', topic, userId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      auditApi.list({
        limit: PAGE,
        skip: pageParam,
        userId: userId ?? undefined,
        actions: topic ? AUDIT_TOPICS[topic].join(',') : undefined,
      }),
    getNextPageParam: (last, all) => (last.length < PAGE ? undefined : all.length * PAGE),
  });
  const rows = log.data?.pages.flat() ?? [];

  return (
    <AdminPageFrame
      title={t('admin.audit')}
      actions={
        <Group gap="sm">
          <Select
            aria-label={t('audit.topic')}
            placeholder={t('audit.allTopics')}
            data={Object.keys(AUDIT_TOPICS).map((key) => ({
              value: key,
              label: t(`auditTopic.${key}`),
            }))}
            value={topic}
            onChange={(v) => setTopic(v as AuditTopic | null)}
            clearable
          />
          {users.data && (
            <Select
              aria-label={t('audit.person')}
              placeholder={t('audit.everyone')}
              data={users.data.map((u) => ({ value: u.id, label: u.name }))}
              value={userId}
              onChange={setUserId}
              searchable
              clearable
            />
          )}
        </Group>
      }
    >
      <Card padding={0} radius="md" withBorder bg="#faf7f1">
        <Table.ScrollContainer minWidth={320}>
          <Table striped verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('audit.when')}</Table.Th>
                <Table.Th>{t('audit.person')}</Table.Th>
                <Table.Th>{t('audit.what')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={row._id}>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>
                    {formatDateTime(row.createdAt)}
                  </Table.Td>
                  <Table.Td>{row.userName || '—'}</Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {t(`auditAction.${row.action}`, { defaultValue: row.action })}
                      {row.entityName ? ` · ${row.entityName}` : ''}
                    </Text>
                    <Text size="sm" c="#55625b">
                      {auditDetails(row)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {log.isLoading && <Loader m="md" size="sm" color="teal" />}
        {log.isSuccess && !rows.length && (
          <Text p="md" c="#55625b">
            {t('app.empty')}
          </Text>
        )}
      </Card>
      {log.hasNextPage && (
        <Button variant="light" loading={log.isFetchingNextPage} onClick={() => log.fetchNextPage()}>
          {t('app.showMore')}
        </Button>
      )}
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default AuditPage;
