import { InputNumber } from 'antd';

interface Props {
  /** Whole tenge; null while nothing is typed. */
  value: number | null;
  onChange: (tenge: number | null) => void;
  max?: number;
  placeholder?: string;
  autoFocus?: boolean;
  status?: 'error' | 'warning';
  id?: string;
}

/** A sum in tenge: thousands apart, the numeric keyboard, no minus. */
export function MoneyInput({ value, onChange, ...rest }: Props) {
  return (
    <InputNumber<number>
      {...rest}
      min={0}
      value={value}
      onChange={onChange}
      formatter={(v) => (v == null ? '' : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' '))}
      parser={(text) => Number((text ?? '').replace(/[^\d.,]/g, '').replace(',', '.'))}
      onFocus={(e) => e.target.select()}
      inputMode="decimal"
      controls={false}
      suffix="₸"
      size="large"
      style={{ width: '100%' }}
    />
  );
}
