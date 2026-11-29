import type { QueryClient } from '@tanstack/react-query';

const staffQueries = ['ops'] as const;

export const menuStaffKey = [...staffQueries, 'session'] as const;
export const opsMenuKey = [...staffQueries, 'menu'] as const;
export const opsBookingKey = [...staffQueries, 'reservations'] as const;
export const staffAccountsKey = [...staffQueries, 'staff-accounts'] as const;
export const tableCatalogKey = [...staffQueries, 'table-catalog'] as const;

export function clearStaffCache(client: QueryClient) {
  client.removeQueries({ queryKey: staffQueries });
}
