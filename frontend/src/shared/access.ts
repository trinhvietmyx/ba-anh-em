import type { StaffRole } from '../api/staff-accounts-api';

export const ROLE_LABELS = {
  customer: 'Khách hàng',
  employee: 'Nhân viên',
  admin: 'Quản trị viên (Admin)',
} as const;

export const STAFF_ROLE_LABELS = {
  employee: ROLE_LABELS.employee,
  kitchen: 'Nhân viên bếp',
  manager: 'Quản lý',
  admin: ROLE_LABELS.admin,
} satisfies Record<StaffRole, string>;

export type Role = keyof typeof ROLE_LABELS;

export const OPS_PATHS = {
  home: '/van-hanh',
  signIn: '/van-hanh/dang-nhap',
  register: '/van-hanh/dang-ky',
  accounts: '/van-hanh/tai-khoan',
  bookings: '/van-hanh/dat-cho',
  floor: '/van-hanh/so-do-ban',
  tableCatalog: '/van-hanh/so-do-ban/danh-muc',
  kitchen: '/van-hanh/chuan-bi-bep',
  deposits: '/van-hanh/dat-coc',
  reports: '/van-hanh/bao-cao',
  menu: '/van-hanh/thuc-don',
  categories: '/van-hanh/thuc-don/danh-muc',
  events: '/van-hanh/dat-tiec',
  reviews: '/van-hanh/danh-gia',
} as const;

const operationalPages = new Set<string>([
  OPS_PATHS.home,
  OPS_PATHS.bookings,
  OPS_PATHS.floor,
  OPS_PATHS.kitchen,
  OPS_PATHS.deposits,
]);
const expandedAdminPages = new Set<string>([
  OPS_PATHS.accounts,
  OPS_PATHS.menu,
  OPS_PATHS.events,
  OPS_PATHS.reviews,
]);

export function canAccessOperations(role: Role, path: string) {
  const [pathPart = ''] = path.split(/[?#]/, 1);
  const pathname = pathPart.replace(/\/+$/, '').toLowerCase();
  if (role === 'customer') return false;
  if (
    operationalPages.has(pathname) ||
    /^\/van-hanh\/dat-cho\/[^/]+$/.test(pathname)
  ) {
    return true;
  }
  return (
    role === 'admin' &&
    (pathname === OPS_PATHS.reports ||
      expandedAdminPages.has(pathname) ||
      /^\/van-hanh\/dat-cho\/[^/]+\/doi-huy$/.test(pathname))
  );
}

export function operationsPageAccess(
  path: string,
  session: { displayRole: Role; permissions: readonly string[] },
  sources: { booking: boolean; menu: boolean },
): 'allowed' | 'denied' | 'unavailable' {
  const pathname = path.split(/[?#]/, 1)[0]?.replace(/\/+$/, '') ?? '';
  if (pathname === OPS_PATHS.accounts)
    return session.displayRole === 'admin' ? 'allowed' : 'denied';
  if (!sources.booking && !sources.menu)
    return canAccessOperations(session.displayRole, path)
      ? 'allowed'
      : 'denied';

  if (pathname === OPS_PATHS.home) return 'allowed';
  let permission: string | undefined;
  if (
    sources.menu &&
    (pathname === OPS_PATHS.menu || pathname === OPS_PATHS.categories)
  )
    permission = 'menu.read';
  else if (sources.booking) {
    if (
      pathname === OPS_PATHS.bookings ||
      /^\/van-hanh\/dat-cho\/[^/]+$/.test(pathname)
    )
      permission = 'reservations.read';
    else if (pathname === OPS_PATHS.floor) permission = 'floorplan.read';
    else if (pathname === OPS_PATHS.tableCatalog) permission = 'menu.write';
    else if (pathname === OPS_PATHS.deposits) permission = 'deposits.read';
    else if (pathname === OPS_PATHS.kitchen) permission = 'kitchen.read';
    else if (pathname === OPS_PATHS.reports) permission = 'reports.read';
    else if (pathname === OPS_PATHS.events) permission = 'events.manage';
    else if (pathname === OPS_PATHS.reviews) permission = 'reviews.manage';
    else if (/^\/van-hanh\/dat-cho\/[^/]+\/doi-huy$/.test(pathname))
      permission = 'reservations.write_changes';
  }
  if (!permission) return 'unavailable';
  return session.permissions.includes(permission) ? 'allowed' : 'denied';
}
