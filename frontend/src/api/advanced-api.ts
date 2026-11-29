import { createHttpClient } from './http-client';

type Items<T> = { items: T[] };
export type EventStatus = 'pending' | 'accepted' | 'declined';
export type ReviewStatus = 'pending' | 'published' | 'declined';

export type EventInput = {
  date: string;
  time: string;
  guests: number;
  occasion: string;
  name: string;
  phone: string;
  note: string;
};

export type GuestEvent = Pick<
  EventInput,
  'date' | 'time' | 'guests' | 'occasion'
> & {
  id: string;
  note: string | null;
  status: EventStatus;
  reservationCode: string | null;
  reservationStatus: string | null;
  decisionNote: string | null;
  createdAt: string;
  version: number;
};

export type StaffEvent = GuestEvent & Pick<EventInput, 'name' | 'phone'>;
export type ReviewInput = { rating: number; comment: string };
export type PublicReview = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};
export type GuestReview = PublicReview & {
  status: ReviewStatus;
  version: number;
  decisionNote: string | null;
};
export type StaffReview = GuestReview & { reservationCode: string };

type Decision<T> = {
  status: Exclude<T, 'pending'>;
  expectedVersion: number;
  note: string;
};

const api = createHttpClient();
const myReviewPath = (code: string) =>
  '/reservations/' + encodeURIComponent(code) + '/reviews';
const opsEvents = '/ops/event-requests';
const opsReviews = '/ops/reviews';
const csrf = (token: string) => ({ 'X-CSRF-Token': token });
const filter = (status: string) =>
  status ? '?status=' + encodeURIComponent(status) : '';

export const advancedKeys = {
  guestEvents: ['guest', 'event-requests'] as const,
  publicReviews: ['reviews', 'public'] as const,
  guestReview: (code: string) => ['guest', 'reviews', code] as const,
  staffEvents: ['ops', 'event-requests'] as const,
  staffReviews: ['ops', 'reviews'] as const,
};

export const advancedApi = {
  guestEvents(signal?: AbortSignal) {
    return api.request<Items<GuestEvent>>('/event-requests', { signal });
  },
  submitEvent(body: EventInput, token: string, key: string) {
    return api.request<GuestEvent>('/event-requests', {
      method: 'POST',
      body,
      headers: { ...csrf(token), 'Idempotency-Key': key },
    });
  },
  staffEvents(status: EventStatus | '', signal?: AbortSignal) {
    return api.request<Items<StaffEvent>>(opsEvents + filter(status), {
      signal,
    });
  },
  decideEvent(id: string, body: Decision<EventStatus>, token: string) {
    return api.request<StaffEvent>(opsEvents + '/' + encodeURIComponent(id), {
      method: 'PATCH',
      body,
      headers: csrf(token),
    });
  },
  publicReviews(signal?: AbortSignal) {
    return api.request<Items<PublicReview>>('/reviews', { signal });
  },
  myReview(code: string, signal?: AbortSignal) {
    return api.request<GuestReview | null>(myReviewPath(code), { signal });
  },
  submitReview(code: string, body: ReviewInput, token: string) {
    return api.request<GuestReview>(myReviewPath(code), {
      method: 'POST',
      body,
      headers: csrf(token),
    });
  },
  staffReviews(status: ReviewStatus | '', signal?: AbortSignal) {
    return api.request<Items<StaffReview>>(opsReviews + filter(status), {
      signal,
    });
  },
  moderateReview(id: string, body: Decision<ReviewStatus>, token: string) {
    return api.request<StaffReview>(opsReviews + '/' + encodeURIComponent(id), {
      method: 'PATCH',
      body,
      headers: csrf(token),
    });
  },
};
