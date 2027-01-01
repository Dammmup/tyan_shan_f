import type { ReactNode } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import { QueryClientProvider } from '@tanstack/react-query';
import ruRU from 'antd/locale/ru_RU';
import kkKZ from 'antd/locale/kk_KZ';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import { queryClient } from './api/queryClient';
import i18n from './i18n';
import { AppRouter } from './routes';
import { LocalServerNotice } from './components/LocalServerNotice';
import { RestaurantTimezoneSync } from './components/RestaurantTimezoneSync';
import { LiveUpdates } from './live/LiveUpdates';
import { appTheme } from './theme';

const LOCALES = { ru: ruRU, kk: kkKZ, en: enUS };

function antLocale(language: string) {
  return LOCALES[language as keyof typeof LOCALES] ?? ruRU;
}

// Toasts and confirmations live outside the tree; give them the same look.
ConfigProvider.config({
  holderRender: (children) => (
    <ConfigProvider theme={appTheme} locale={antLocale(i18n.language)}>
      {children}
    </ConfigProvider>
  ),
});

/**
 * Only Ant Design is global — it is what the waiter, cashier and kitchen
 * screens are built from. Mantine is set up inside the admin shell, so staff
 * devices never download it.
 */
function Providers({ children }: { children: ReactNode }) {
  const { i18n: translation } = useTranslation();
  return (
    <ConfigProvider theme={appTheme} locale={antLocale(translation.language)}>
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Providers>
        <LiveUpdates />
        <RestaurantTimezoneSync />
        <LocalServerNotice />
        <AppRouter />
      </Providers>
    </QueryClientProvider>
  );
}
