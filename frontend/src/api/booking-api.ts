import type { operations } from '@ba-anh-em/api-contract';
import { createHttpClient } from './http-client';

type Availability =
  operations['getAvailability']['responses'][200]['content']['application/json'];
type GuestSession =
  operations['establishGuestSession']['responses'][200]['content']['application/json'];
export type SavedBooking =
  operations['getGuestReservation']['responses'][200]['content']['application/json'];
export type NewBooking =
  operations['createReservation']['requestBody']['content']['application/json'];
export type PreorderInput =
  operations['replacePreorder']['requestBody']['content']['application/json'];
type PreorderResult =
  operations['replacePreorder']['responses'][200]['content']['application/json'];

const api = createHttpClient();
export { bookingUsesApi } from './data-source';
export const guestBookingKey = (reference: string) =>
  ['booking', 'guest-result', reference] as const;

export const bookingApi = {
  availability(date: string, guests: number) {
    const query = new URLSearchParams({ date, guests: String(guests) });
    return api.request<Availability>(`/availability-slots?${query}`, {
      timeoutMs: 8_000,
    });
  },
  session() {
    return api.request<GuestSession>('/guest/sessions', {
      method: 'POST',
      timeoutMs: 8_000,
    });
  },
  create(payload: NewBooking, key: string, csrfToken: string) {
    return api.request<SavedBooking>('/reservations', {
      method: 'POST',
      body: payload,
      headers: { 'Idempotency-Key': key, 'X-CSRF-Token': csrfToken },
      timeoutMs: 8_000,
    });
  },
  attempt(key: string) {
    return api.request<SavedBooking>('/guest/reservation-attempts', {
      headers: { 'Idempotency-Key': key },
      timeoutMs: 8_000,
    });
  },
  get(id: string, signal: AbortSignal) {
    return api.request<SavedBooking>(
      `/reservations/${encodeURIComponent(id)}`,
      { signal },
    );
  },
  savePreorder(
    id: string,
    input: PreorderInput,
    key: string,
    csrfToken: string,
  ) {
    return api.request<PreorderResult>(
      `/reservations/${encodeURIComponent(id)}/preorders`,
      {
        method: 'PUT',
        body: input,
        headers: { 'Idempotency-Key': key, 'X-CSRF-Token': csrfToken },
        timeoutMs: 8_000,
      },
    );
  },
};
