import { OPS_PATHS, type Role } from '../shared/access.ts';

type StaffRole = Exclude<Role, 'customer'>;

const operationsReturnPaths = new Set<string>([
  OPS_PATHS.home,
  OPS_PATHS.accounts,
  OPS_PATHS.bookings,
  OPS_PATHS.floor,
  OPS_PATHS.tableCatalog,
  OPS_PATHS.kitchen,
  OPS_PATHS.deposits,
  OPS_PATHS.reports,
  OPS_PATHS.menu,
  OPS_PATHS.categories,
  OPS_PATHS.events,
  OPS_PATHS.reviews,
]);

function isAllowedReturnTo(value: string) {
  if (
    value.length > 512 ||
    /[\\#]/u.test(value) ||
    [...value].some((character) => character.charCodeAt(0) < 33) ||
    !/^\/van-hanh(?:\/|\?|$)/u.test(value)
  ) {
    return false;
  }

  const rawPath = value.split('?', 1)[0] ?? '';
  if (/[%.]/u.test(rawPath)) return false;

  let target: URL;
  try {
    target = new URL(value, 'https://operations.local');
  } catch {
    return false;
  }

  if (target.origin !== 'https://operations.local' || target.hash) return false;
  const pathname = target.pathname.replace(/\/$/u, '');
  return (
    operationsReturnPaths.has(pathname) ||
    /^\/van-hanh\/dat-cho\/[A-Za-z0-9_-]+(?:\/doi-huy)?$/u.test(pathname)
  );
}

export function staffReturnPath(returnTo = '') {
  if (!isAllowedReturnTo(returnTo)) return OPS_PATHS.home;
  const target = new URL(returnTo, 'https://operations.local');
  const path = target.pathname + target.search;
  return path.length <= 512 ? path : OPS_PATHS.home;
}

export function staffRole(displayRole: StaffRole): StaffRole {
  return displayRole;
}
