import { Tabs } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { ModifiersTab } from '../../components/menu/ModifiersTab';
import { ProductsTab } from '../../components/menu/ProductsTab';

export function MenuPage() {
  const { t } = useTranslation();
  return (
    <AdminPageFrame title={t('admin.menu')}>
      <Tabs defaultValue="products" keepMounted={false}>
        <Tabs.List mb="md">
          <Tabs.Tab value="products">{t('admin.products')}</Tabs.Tab>
          <Tabs.Tab value="modifiers">{t('admin.modifiers')}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="products">
          <ProductsTab />
        </Tabs.Panel>
        <Tabs.Panel value="modifiers">
          <ModifiersTab />
        </Tabs.Panel>
      </Tabs>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default MenuPage;
