import { createHttpClient } from './http-client';
import type { OpsReservation } from './operations-api';

export type ChangeKind = 'reschedule' | 'cancel';
export type ChangeStatus = 'pending' | 'approved' | 'rejected';
export type ChangeRequest = {
  id: string;
  kind: ChangeKind;
  status: ChangeStatus;
  version: number;
  reason: string;
  proposedDate: string | null;
  proposedTime: string | null;
  proposedGuestCount: number | null;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
};
export type CreateChangeInput = { reason: string; expectedVersion: number } & (
  | { kind: 'cancel' }
  | { kind: 'reschedule'; date: string; time: string; guests: number }
);
export type ChangeDecisionInput = { expectedVersion: number } & (
  | { status: 'approved'; expectedReservationVersion: number }
  | { status: 'rejected'; reason: string }
);
type ChangeList = { items: ChangeRequest[] };
type GuestChanges = ChangeList & { canRequest: boolean };
type StaffChanges = ChangeList & {
  reservation: OpsReservation;
  canApprove: boolean;
};
type ChangeDecision = { request: ChangeRequest; reservation: OpsReservation };

const client = createHttpClient();
const requestPath = (id: string, staff = false) =>
  (staff ? '/ops' : '') +
  '/reservations/' +
  encodeURIComponent(id) +
  '/change-requests';

export const guestChangesKey = (code: string) =>
  ['booking', 'guest-changes', code] as const;

export const reservationChangesApi = {
  guestList(code: string, signal: AbortSignal) {
    return client.request<GuestChanges>(requestPath(code), { signal });
  },
  create(code: string, body: CreateChangeInput, key: string, csrf: string) {
    return client.request<ChangeRequest>(requestPath(code), {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': key, 'X-CSRF-Token': csrf },
    });
  },
  operationsList(id: string, signal: AbortSignal) {
    return client.request<StaffChanges>(requestPath(id, true), { signal });
  },
  decide(
    id: string,
    changeId: string,
    body: ChangeDecisionInput,
    csrf: string,
  ) {
    return client.request<ChangeDecision>(
      requestPath(id, true) + '/' + encodeURIComponent(changeId),
      { method: 'PATCH', body, headers: { 'X-CSRF-Token': csrf } },
    );
  },
};
