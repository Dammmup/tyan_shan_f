/** What a role can be allowed to do, grouped the way an owner thinks about it. */
export const PERMISSION_GROUPS = [
  {
    key: 'floor',
    permissions: ['ORDER_VIEW', 'ORDER_CREATE', 'ORDER_CANCEL', 'ORDER_DISCOUNT'],
  },
  {
    key: 'till',
    permissions: ['PAYMENT_CREATE', 'PAYMENT_REFUND', 'SHIFT_OPEN', 'SHIFT_CLOSE', 'SHIFT_CASH'],
  },
  {
    key: 'kitchen',
    permissions: ['KITCHEN_VIEW', 'KITCHEN_MANAGE', 'PRINTER_MANAGE', 'PRINT_JOB_MANAGE'],
  },
  {
    key: 'menu',
    permissions: ['MENU_MANAGE', 'MENU_STOPLIST', 'DISCOUNT_MANAGE', 'HALL_MANAGE', 'TABLE_MANAGE'],
  },
  {
    key: 'office',
    permissions: [
      'REPORT_VIEW',
      'AUDIT_VIEW',
      'USER_MANAGE',
      'ROLE_MANAGE',
      'RESTAURANT_MANAGE',
    ],
  },
] as const;
