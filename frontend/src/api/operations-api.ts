import type { operations } from '@ba-anh-em/api-contract';
import { createHttpClient } from './http-client';

type List = operations['listOpsReservations'];
type Floor = operations['getFloorplan'];
type Detail = operations['getOpsReservation'];
type Allocate = operations['replaceAllocation'];
type Event = operations['recordServiceEvent'];
type Kitchen = operations['getKitchenPreparations'];
type Report = operations['getOpsReports'];
type ListResponse = List['responses'][200]['content']['application/json'];
type FloorResponse = Floor['responses'][200]['content']['application/json'];
type ReservationCode = { code?: string };
export type OpsSummary = ListResponse['items'][number] & ReservationCode;
type Listing = Omit<ListResponse, 'items'> & { items: OpsSummary[] };
export type OpsReservation =
  Detail['responses'][200]['content']['application/json'] & ReservationCode;
export type OpsFloorReservation = OpsSummary & {
  allowsMultipleTables?: boolean;
};
export type OpsFloorplan = Omit<FloorResponse, 'reservations'> & {
  reservations: OpsFloorReservation[];
};
type KitchenResponse = Kitchen['responses'][200]['content']['application/json'];
export type KitchenStatus = 'pending' | 'preparing' | 'ready' | 'cancelled';
export type KitchenTicket = KitchenResponse['tickets'][number] & {
  code?: string;
  note?: string | null;
  kitchenStatus?: KitchenStatus;
  version?: number;
};
export type OpsKitchenResponse = Omit<KitchenResponse, 'tickets'> & {
  tickets: KitchenTicket[];
};
type ReportResponse = Report['responses'][200]['content']['application/json'];
export type ReportGranularity = 'day' | 'week' | 'month';
export type OpsReportResponse = Omit<ReportResponse, 'metrics'> & {
  metrics: {
    key: string;
    unit: 'count' | 'vnd' | 'ratio';
    value: number | null;
  }[];
  buckets?: {
    date: string;
    reservations: number;
    guests: number;
    noShows: number;
  }[];
  topDishes?: { dishId: string; name: string; quantity: number }[];
};
export type OpsListFilter = NonNullable<List['parameters']['query']> & {
  hasPendingChange?: boolean;
};
type OpsFloorFilter = Floor['parameters']['query'];
export type AllocationInput =
  Allocate['requestBody']['content']['application/json'];
export type ServiceEventInput =
  Event['requestBody']['content']['application/json'];
export interface DiningArea {
  id: string;
  name: string;
  isActive: boolean;
}
export interface DiningTableInput {
  code: string;
  areaId: string;
  seats: number;
  isActive: boolean;
  positionX: number | null;
  positionY: number | null;
}
export interface DiningTable extends DiningTableInput {
  id: string;
  version: number;
}
interface TableCatalogData {
  areas: DiningArea[];
  items: DiningTable[];
}

const client = createHttpClient();
export { opsBookingKey, tableCatalogKey } from './staff-cache';
const reservations = '/ops/reservations';
const diningTables = '/ops/dining-tables';
const path = (id: string) => `${reservations}/${encodeURIComponent(id)}`;

function query(filters: Record<string, string | number | boolean | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters))
    if (value !== undefined && value !== '') params.set(name, String(value));
  return params.toString();
}

export const operationsApi = {
  list(filters: OpsListFilter, signal: AbortSignal) {
    return client.request<Listing>(`${reservations}?${query(filters)}`, {
      signal,
    });
  },
  detail(id: string, signal: AbortSignal) {
    return client.request<OpsReservation>(path(id), { signal });
  },
  floor(filters: OpsFloorFilter, signal: AbortSignal) {
    return client.request<OpsFloorplan>(`/ops/floorplans?${query(filters)}`, {
      signal,
    });
  },
  tableCatalog(signal: AbortSignal) {
    return client.request<TableCatalogData>(diningTables, { signal });
  },
  saveDiningTable(
    body: DiningTableInput,
    csrf: string,
    target?: Pick<DiningTable, 'id' | 'version'>,
  ) {
    return client.request<DiningTable>(
      target
        ? `${diningTables}/${encodeURIComponent(target.id)}`
        : diningTables,
      {
        method: target ? 'PATCH' : 'POST',
        body: target ? { ...body, expectedVersion: target.version } : body,
        headers: { 'X-CSRF-Token': csrf },
      },
    );
  },
  kitchen(filters: Kitchen['parameters']['query'], signal: AbortSignal) {
    return client.request<OpsKitchenResponse>(
      `/ops/kitchen/preparations?${query(filters)}`,
      { signal },
    );
  },
  updateKitchen(
    id: string,
    status: 'preparing' | 'ready',
    expectedVersion: number,
    csrf: string,
  ) {
    return client.request<KitchenTicket>(
      '/ops/kitchen/preparations/' + encodeURIComponent(id),
      {
        method: 'PATCH',
        body: { status, expectedVersion },
        headers: { 'X-CSRF-Token': csrf },
      },
    );
  },
  report(
    filters: Report['parameters']['query'] & {
      granularity?: ReportGranularity;
    },
    signal: AbortSignal,
  ) {
    return client.request<OpsReportResponse>(`/ops/reports?${query(filters)}`, {
      signal,
    });
  },
  allocate(id: string, body: AllocationInput, key: string, csrf: string) {
    return client.request<OpsSummary>(`${path(id)}/allocations`, {
      method: 'PUT',
      body,
      headers: { 'Idempotency-Key': key, 'X-CSRF-Token': csrf },
    });
  },
  event(id: string, body: ServiceEventInput, key: string, csrf: string) {
    return client.request<OpsReservation>(`${path(id)}/service-events`, {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': key, 'X-CSRF-Token': csrf },
    });
  },
};
