import type { operations } from '@ba-anh-em/api-contract';
import { ApiServiceError } from './contracts';
import { createHttpClient } from './http-client';
import { opsBookingKey } from './operations-api';

type Create = operations['createOrGetDeposit'];
type GuestRead = operations['getGuestDeposit'];
type Queue = operations['listOpsDeposits'];
type OpsRead = operations['getOpsDeposit'];
type Record = operations['recordDepositReconciliation'];

export type GuestDeposit =
  GuestRead['responses'][200]['content']['application/json'];
type QueueResponse = Queue['responses'][200]['content']['application/json'];
type ReservationCode = { reservationCode?: string };
export type OpsDepositsPage = Omit<QueueResponse, 'items'> & {
  items: (QueueResponse['items'][number] & ReservationCode)[];
};
export type OpsDeposit =
  OpsRead['responses'][200]['content']['application/json'] & ReservationCode;
export type ReconciliationInput =
  Record['requestBody']['content']['application/json'];
export type DepositListFilter = NonNullable<Queue['parameters']['query']>;
export const guestDepositKey = (reservation: string, id: string) =>
  ['guest-deposit', reservation, id] as const;
export const opsDepositKey = [...opsBookingKey, 'deposits'] as const;

const http = createHttpClient();
const guestPath = (reservation: string) =>
  `/reservations/${encodeURIComponent(reservation)}/deposits`;
const opsPath = (id: string) => `/ops/deposits/${encodeURIComponent(id)}`;
const headers = (key: string, csrf: string) => ({
  'Idempotency-Key': key,
  'X-CSRF-Token': csrf,
});

export const depositsApi = {
  create(reservation: string, key: string, csrf: string) {
    return http.request<
      Create['responses'][201]['content']['application/json']
    >(guestPath(reservation), {
      method: 'POST',
      headers: headers(key, csrf),
    });
  },
  guest(reservation: string, id: string, signal: AbortSignal) {
    return http.request<GuestDeposit>(
      `${guestPath(reservation)}/${encodeURIComponent(id)}`,
      { signal },
    );
  },
  list(filters: DepositListFilter, signal: AbortSignal) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([name, value]) => {
      if (value) query.set(name, String(value));
    });
    return http.request<OpsDepositsPage>(`/ops/deposits?${query}`, { signal });
  },
  ops(id: string, signal: AbortSignal) {
    return http.request<OpsDeposit>(opsPath(id), { signal });
  },
  async reconcile(
    id: string,
    body: ReconciliationInput,
    key: string,
    csrf: string,
  ) {
    try {
      return await http.request<OpsDeposit>(`${opsPath(id)}/reconciliations`, {
        method: 'POST',
        body,
        headers: headers(key, csrf),
      });
    } catch (failure) {
      if (
        failure instanceof ApiServiceError &&
        failure.status >= 400 &&
        failure.status < 500
      )
        throw failure;
      try {
        return await http.request<OpsDeposit>(opsPath(id), {
          headers: { 'Idempotency-Key': key },
          timeoutMs: 5_000,
        });
      } catch {
        throw failure;
      }
    }
  },
};
