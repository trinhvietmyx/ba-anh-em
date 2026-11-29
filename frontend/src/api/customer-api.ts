import type { SavedBooking } from './booking-api';
import { ApiServiceError } from './contracts';
import { createHttpClient } from './http-client';

type Credentials = { username: string; password: string };
export type CustomerSession = {
  csrfToken: string;
  user: { id: string; displayName: string; username: string };
};
export type CustomerReservation = Pick<
  SavedBooking,
  'id' | 'date' | 'time' | 'guests' | 'status'
>;
type ReservationPage = {
  items: CustomerReservation[];
  nextCursor: string | null;
};

const client = createHttpClient();
const sessionPath = '/customer/sessions';
const currentPath = sessionPath + '/current';
const csrf = (token: string) => ({ 'X-CSRF-Token': token });

export const customerApi = {
  async current(signal: AbortSignal) {
    try {
      return await client.request<CustomerSession>(currentPath, { signal });
    } catch (error) {
      if (error instanceof ApiServiceError && error.status === 401) return null;
      throw error;
    }
  },
  register(body: Credentials & { displayName: string }) {
    return client.request<void>('/customers', { method: 'POST', body });
  },
  login(body: Credentials) {
    return client.request<CustomerSession>(sessionPath, {
      method: 'POST',
      body,
    });
  },
  logout(token: string) {
    return client.request<void>(currentPath, {
      method: 'DELETE',
      headers: csrf(token),
    });
  },
  changePassword(currentPassword: string, newPassword: string, token: string) {
    return client.request<void>('/customer/passwords', {
      method: 'PATCH',
      headers: csrf(token),
      body: { currentPassword, newPassword },
    });
  },
  history(cursor: string | null, signal: AbortSignal) {
    const query = cursor ? '?' + new URLSearchParams({ cursor }) : '';
    return client.request<ReservationPage>('/customer/reservations' + query, {
      signal,
    });
  },
};
