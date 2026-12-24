export type TableVariant =
  | 'default'
  | 'bordered'
  | 'minimal'
  | 'striped'
  | 'modern'
  | 'compact'
  | 'elevated'
  | 'tinted'
  | 'outlined'
  | 'soft'
  | 'floating-actions';

export interface TableVariantOption {
  id: TableVariant;
  label: string;
}

export const TABLE_VARIANTS: TableVariantOption[] = [
  { id: 'modern', label: 'Modern' },
  { id: 'default', label: 'Default' },
  { id: 'bordered', label: 'Bordered' },
  { id: 'striped', label: 'Striped' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'compact', label: 'Compact' },
  { id: 'elevated', label: 'Elevated' },
  { id: 'tinted', label: 'Tinted' },
  { id: 'outlined', label: 'Outlined' },
  { id: 'soft', label: 'Soft' },
  { id: 'floating-actions', label: 'Floating Actions' },
];

export type TableSize = 'sm' | 'md' | 'lg';

export type TableLayout = 'table' | 'compact' | 'card' | 'auto';

export interface VariantProps {
  variant?: TableVariant;
  size?: TableSize;
  layout?: TableLayout;
  hoverable?: boolean;
}
