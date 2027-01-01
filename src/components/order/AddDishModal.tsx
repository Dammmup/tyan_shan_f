import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Checkbox, Flex, Input, Modal, Radio, Typography, message } from 'antd';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ordersApi } from '../../api/endpoints';
import type { ModifierGroup, Product } from '../../types';
import { apiMessage } from '../../utils/apiError';
import { formatMoney } from '../../utils/money';
import { newRequestId } from '../../utils/requestId';

const { Text } = Typography;

const MAX_PORTIONS = 50;

/** How many options of a group must and may be picked; the server checks the same. */
function limitsOf(group: ModifierGroup, picked: number) {
  const least = group.minSelect ?? 0;
  const min = group.required ? Math.max(1, least) : picked > 0 ? least : 0;
  const max = group.maxSelect && group.maxSelect > 0 ? group.maxSelect : Infinity;
  return { min, max };
}

interface Props {
  product: Product | null;
  orderId: string;
  onClose: () => void;
}

/** Portions, options and a note for the kitchen. */
export function AddDishModal({ product, orderId, onClose }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const requestId = useRef('');

  useEffect(() => {
    if (!product) return;
    requestId.current = newRequestId();
    setQuantity(1);
    setNote('');
    setChosen([]);
  }, [product]);

  const groups = (product?.modifierGroups ?? []).filter((g) => g.modifiers.length);
  const pickedIn = (group: ModifierGroup) =>
    chosen.filter((id) => group.modifiers.some((m) => m._id === id));
  const complete = groups.every((g) => {
    const count = pickedIn(g).length;
    const { min, max } = limitsOf(g, count);
    return count >= min && count <= max;
  });
  const extra = groups
    .flatMap((g) => g.modifiers)
    .filter((m) => chosen.includes(m._id))
    .reduce((sum, m) => sum + m.priceTiyns, 0);

  const add = useMutation({
    mutationFn: () =>
      ordersApi.addItem(orderId, {
        productId: product!._id,
        quantity,
        modifierIds: chosen,
        note: note.trim() || undefined,
        clientRequestId: requestId.current,
      }),
    onSuccess: (order) => {
      queryClient.setQueryData(['order', orderId], order);
      onClose();
    },
    onError: (error) => message.error(apiMessage(error), 6),
  });

  const choose = (group: ModifierGroup, ids: string[]) =>
    setChosen((now) => [
      ...now.filter((id) => !group.modifiers.some((m) => m._id === id)),
      ...ids,
    ]);

  const ruleOf = (group: ModifierGroup) => {
    const { min, max } = limitsOf(group, pickedIn(group).length);
    if (min > 0 && min === max) return t('waiter.pickExactly', { count: min });
    return [
      min > 0 ? t('waiter.pickAtLeast', { count: min }) : t('waiter.optional'),
      max === Infinity ? '' : t('waiter.pickAtMost', { count: max }),
    ]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <Modal
      open={Boolean(product)}
      title={product?.name}
      onCancel={onClose}
      onOk={() => add.mutate()}
      confirmLoading={add.isPending}
      okText={`${t('waiter.add')} · ${formatMoney(((product?.priceTiyns ?? 0) + extra) * quantity)}`}
      okButtonProps={{ size: 'large', disabled: !complete }}
      cancelButtonProps={{ size: 'large' }}
    >
      <Flex vertical gap={18}>
        <Flex align="center" gap={12}>
          <Button
            size="large"
            icon={<MinusOutlined />}
            disabled={quantity <= 1}
            aria-label={t('waiter.less')}
            onClick={() => setQuantity((n) => n - 1)}
          />
          <Text strong style={{ fontSize: 22, minWidth: 36, textAlign: 'center' }}>
            {quantity}
          </Text>
          <Button
            size="large"
            icon={<PlusOutlined />}
            disabled={quantity >= MAX_PORTIONS}
            aria-label={t('waiter.more')}
            onClick={() => setQuantity((n) => n + 1)}
          />
        </Flex>

        {groups.map((group) => {
          const picked = pickedIn(group);
          const { max } = limitsOf(group, picked.length);
          const options = group.modifiers.map((m) => ({
            value: m._id,
            label: m.priceTiyns ? `${m.name} (+${formatMoney(m.priceTiyns)})` : m.name,
            disabled: max !== 1 && picked.length >= max && !picked.includes(m._id),
          }));
          return (
            <div key={group._id}>
              <Text strong>{group.name}</Text> <Text type="secondary">{ruleOf(group)}</Text>
              {max === 1 && group.required ? (
                <Radio.Group
                  className="option-list"
                  value={picked[0]}
                  options={options}
                  onChange={(e) => choose(group, [e.target.value as string])}
                />
              ) : (
                <Checkbox.Group
                  className="option-list"
                  value={picked}
                  options={options}
                  onChange={(ids) => choose(group, max === 1 ? ids.slice(-1) : ids)}
                />
              )}
            </div>
          );
        })}

        <label>
          <Text>{t('waiter.itemNote')}</Text>
          <Input.TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('waiter.itemNotePlaceholder')}
            maxLength={200}
            rows={2}
            style={{ marginTop: 6 }}
          />
        </label>
      </Flex>
    </Modal>
  );
}
