import { Tabs } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { DishesTab } from '../../components/stock/DishesTab';
import { IngredientsTab } from '../../components/stock/IngredientsTab';
import { RecipesTab } from '../../components/stock/RecipesTab';

export function StockPage() {
  const { t } = useTranslation();
  return (
    <AdminPageFrame title={t('hub.expStock')} hint={t('admin.stockHint')}>
      <Tabs defaultValue="dishes" keepMounted={false}>
        <Tabs.List mb="md">
          <Tabs.Tab value="dishes">{t('admin.stockDishes')}</Tabs.Tab>
          <Tabs.Tab value="ingredients">{t('admin.stockIngredients')}</Tabs.Tab>
          <Tabs.Tab value="recipes">{t('admin.stockRecipes')}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="dishes">
          <DishesTab />
        </Tabs.Panel>
        <Tabs.Panel value="ingredients">
          <IngredientsTab />
        </Tabs.Panel>
        <Tabs.Panel value="recipes">
          <RecipesTab />
        </Tabs.Panel>
      </Tabs>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default StockPage;
