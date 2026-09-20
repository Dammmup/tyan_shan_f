import { Drawer, NavLink, ScrollArea, Text } from '@mantine/core';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

type Entry = { labelKey: string; to: string };
type Section = { titleKey: string; entries: Entry[] };

/**
 * Direct navigation between admin screens.
 *
 * The shell only had a back arrow to the hub, so moving from a report to the
 * menu took three taps through the hub. This is the same set of destinations,
 * one tap away, and it is a drawer because that is what works at phone width.
 */
const SECTIONS: Section[] = [
  {
    titleKey: 'hub.groupShift',
    entries: [
      { labelKey: 'admin.dashboard', to: '/admin' },
      { labelKey: 'cashier.title', to: '/admin/pos' },
      { labelKey: 'cashier.closeShift', to: '/admin/pos?action=close' },
      { labelKey: 'waiter.title', to: '/admin/floor' },
      { labelKey: 'kitchen.title', to: '/admin/kitchen-view' },
    ],
  },
  {
    titleKey: 'admin.reports',
    entries: [
      { labelKey: 'hub.revTotal', to: '/admin/reports/view/dashboard' },
      { labelKey: 'admin.reportWaiters', to: '/admin/reports/view/waiters' },
      { labelKey: 'admin.reportProducts', to: '/admin/reports/view/products' },
      { labelKey: 'admin.reportPayments', to: '/admin/reports/view/payments' },
      { labelKey: 'admin.reportCancellations', to: '/admin/reports/view/cancellations' },
      { labelKey: 'admin.reportShifts', to: '/admin/reports/view/shifts' },
    ],
  },
  {
    titleKey: 'hub.groupOps',
    entries: [
      { labelKey: 'admin.menu', to: '/admin/menu' },
      { labelKey: 'admin.halls', to: '/admin/halls' },
      { labelKey: 'hub.expStock', to: '/admin/stock' },
      { labelKey: 'admin.discounts', to: '/admin/discounts' },
      { labelKey: 'admin.printers', to: '/admin/printers' },
      { labelKey: 'admin.printJobs', to: '/admin/print-jobs' },
    ],
  },
  {
    titleKey: 'hub.groupStaff',
    entries: [
      { labelKey: 'admin.employees', to: '/admin/employees' },
      { labelKey: 'admin.roles', to: '/admin/roles' },
      { labelKey: 'admin.audit', to: '/admin/audit' },
      { labelKey: 'admin.settings', to: '/admin/settings' },
    ],
  },
];

export function AdminNavDrawer({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const current = location.pathname + location.search;

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={t('app.menu')}
      size="min(320px, 85vw)"
      padding="sm"
      scrollAreaComponent={ScrollArea.Autosize}
      zIndex={500}
    >
      {SECTIONS.map((section) => (
        <div key={section.titleKey} style={{ marginBottom: 12 }}>
          <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={4}>
            {t(section.titleKey)}
          </Text>
          {section.entries.map((entry) => (
            <NavLink
              key={entry.to}
              label={t(entry.labelKey)}
              active={current === entry.to}
              color="teal"
              variant="light"
              onClick={() => go(entry.to)}
              style={{ borderRadius: 8 }}
            />
          ))}
        </div>
      ))}
    </Drawer>
  );
}
