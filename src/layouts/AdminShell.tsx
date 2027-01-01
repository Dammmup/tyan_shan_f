import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { AdminLayout } from './AdminLayout';
import { mantineTheme, mantineVariables } from '../theme/mantine';

/**
 * Mantine lives here rather than at the app root because only the admin screens
 * use it. Loading it from the root put ~375 kB of a second UI kit, plus its
 * stylesheet, in front of every waiter opening a table on a handheld.
 */
export default function AdminShell() {
  return (
    <MantineProvider
      theme={mantineTheme}
      cssVariablesResolver={mantineVariables}
      defaultColorScheme="light"
    >
      <ModalsProvider>
        <Notifications position="top-right" zIndex={4000} />
        <AdminLayout />
      </ModalsProvider>
    </MantineProvider>
  );
}
