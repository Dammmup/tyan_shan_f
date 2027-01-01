import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Empty, Flex, Input, Spin, Tag } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { menuApi } from '../../api/endpoints';
import type { Product } from '../../types';
import { formatMoney } from '../../utils/money';

/** The menu rarely changes, and when it does the server says so. */
const MENU_FRESH_MS = 5 * 60 * 1000;

interface Props {
  hallId?: string;
  disabled: boolean;
  /** Portions of each dish on the bill and not sent to the kitchen yet. */
  counts: Record<string, number>;
  onAdd: (product: Product) => void;
  onDetails: (product: Product) => void;
}

function needsChoice(product: Product): boolean {
  return (product.modifierGroups ?? []).some((g) => g.required && g.modifiers.length);
}

/** The menu: find a dish by name or category, one tap to add it. */
export function DishPicker({ hallId, disabled, counts, onAdd, onDetails }: Props) {
  const { t } = useTranslation();
  const [categoryId, setCategoryId] = useState<string>();
  const [search, setSearch] = useState('');

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.categories,
    staleTime: MENU_FRESH_MS,
  });
  // The whole menu at once: switching categories and searching is instant.
  const products = useQuery({
    queryKey: ['products', 'hall', hallId],
    queryFn: () => menuApi.products({ hallId }),
    enabled: Boolean(hallId),
    staleTime: MENU_FRESH_MS,
  });

  const active = categoryId ?? categories.data?.[0]?._id;
  const wanted = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      (products.data ?? []).filter(
        (p) =>
          p.availability !== 'HIDDEN' &&
          (wanted ? p.name.toLowerCase().includes(wanted) : p.categoryId === active),
      ),
    [products.data, wanted, active],
  );

  return (
    <div>
      <Input.Search
        allowClear
        size="large"
        placeholder={t('waiter.findDish')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {!wanted && (
        <div className="category-strip" role="tablist">
          {(categories.data ?? []).map((c) => (
            <Button
              key={c._id}
              role="tab"
              aria-selected={active === c._id}
              type={active === c._id ? 'primary' : 'default'}
              size="large"
              onClick={() => setCategoryId(c._id)}
            >
              {c.name}
            </Button>
          ))}
        </div>
      )}
      {products.isLoading && (
        <Flex justify="center" style={{ padding: 32 }}>
          <Spin size="large" />
        </Flex>
      )}
      {products.isSuccess && !visible.length && (
        <Empty description={t('waiter.noDishes')} style={{ padding: 24 }} />
      )}
      <div className="dish-grid">
        {visible.map((product) => {
          const stopped = product.availability === 'STOPPED';
          const count = counts[product._id] ?? 0;
          return (
            <div key={product._id} className={`dish${stopped ? ' dish--stopped' : ''}`}>
              <button
                type="button"
                className="dish-main"
                disabled={stopped || disabled}
                onClick={() => (needsChoice(product) ? onDetails(product) : onAdd(product))}
              >
                <span className="dish-name">{product.name}</span>
                <span className="dish-price">{formatMoney(product.priceTiyns)}</span>
                {stopped && (
                  <Tag color="red" style={{ alignSelf: 'flex-start' }}>
                    {t('waiter.stopped')}
                  </Tag>
                )}
              </button>
              {count > 0 && <span className="dish-count">{count}</span>}
              {!stopped && (
                <Button
                  type="text"
                  className="dish-details"
                  icon={<MoreOutlined />}
                  disabled={disabled}
                  aria-label={`${t('waiter.dishDetails')}: ${product.name}`}
                  onClick={() => onDetails(product)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
