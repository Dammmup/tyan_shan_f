import { Group, SegmentedControl, Select, Stack, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { Shift } from '../../types';
import { todayIso, type ReportScopeState, type ScopeMode } from '../../utils/reportScope';
import { formatDateTime } from '../../utils/time';

/**
 * One scope control for every report.
 *
 * A shift is offered alongside the dates because a service that runs past
 * midnight lands in two calendar days but in a single shift — picking the shift
 * is the only way to see what that evening actually took.
 */
export function ReportScopePicker({
  value,
  onChange,
  shifts,
}: {
  value: ReportScopeState;
  onChange: (next: ReportScopeState) => void;
  shifts?: Shift[];
}) {
  const { t } = useTranslation();
  const max = todayIso();

  return (
    <Stack gap="xs" w="100%">
      <SegmentedControl
        fullWidth
        value={value.mode}
        onChange={(mode) => onChange({ ...value, mode: mode as ScopeMode })}
        data={[
          { label: t('report.periodDay'), value: 'day' },
          { label: t('report.periodRange'), value: 'range' },
          { label: t('report.periodShift'), value: 'shift' },
        ]}
      />

      {value.mode === 'day' && (
        <TextInput
          type="date"
          aria-label={t('report.periodDay')}
          max={max}
          value={value.day}
          onChange={(e) => onChange({ ...value, day: e.currentTarget.value })}
        />
      )}

      {value.mode === 'range' && (
        <Group gap="xs" grow wrap="wrap">
          <TextInput
            type="date"
              max={value.to || max}
            label={t('report.from')}
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.currentTarget.value })}
          />
          <TextInput
            type="date"
              min={value.from}
            max={max}
            label={t('report.to')}
            value={value.to}
            onChange={(e) => onChange({ ...value, to: e.currentTarget.value })}
          />
        </Group>
      )}

      {value.mode === 'shift' && (
        <Select
          aria-label={t('report.pickShift')}
          placeholder={t('report.pickShift')}
          value={value.shiftId ?? null}
          onChange={(shiftId) => onChange({ ...value, shiftId: shiftId ?? undefined })}
          nothingFoundMessage={t('app.empty')}
          data={(shifts || []).map((s) => ({
            value: s._id,
            label: `${formatDateTime(s.openedAt)} · ${
              s.status === 'OPEN' ? t('cashier.shiftIsOpen') : formatDateTime(s.closedAt)
            }`,
          }))}
        />
      )}
    </Stack>
  );
}
