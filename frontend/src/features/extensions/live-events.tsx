import { useRef, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
  advancedApi,
  advancedKeys,
  type EventInput,
  type GuestEvent,
} from '../../api/advanced-api';
import { bookingApi } from '../../api/booking-api';
import { TIMES, displayDate, todayAtVenue } from '../../shared/model';
import { BookingFrame, BookingReadFeedback } from '../booking/booking-ui';
import { Badge, Notice, Panel } from '../../shared/ui';

export const eventLabels = {
  pending: 'Chờ xử lý',
  accepted: 'Đã duyệt',
  declined: 'Đã từ chối',
} as const;

export function EventSummary({ item }: { item: GuestEvent }) {
  const cancelled = item.reservationStatus === 'cancelled';
  return (
    <>
      <div className="row">
        <h3>{item.occasion}</h3>
        <Badge
          tone={
            cancelled || item.status === 'declined'
              ? 'danger'
              : item.status === 'accepted'
                ? 'success'
                : 'warning'
          }
        >
          {cancelled ? 'Lượt tiệc đã hủy' : eventLabels[item.status]}
        </Badge>
      </div>
      <p>
        {displayDate(item.date)} · {item.time} · {item.guests} khách
      </p>
      {item.note && <p>{item.note}</p>}
      {item.decisionNote && <p>Phản hồi của nhà hàng: {item.decisionNote}</p>}
    </>
  );
}

export function LiveEventRequest() {
  const client = useQueryClient();
  const last = useRef<{ key: string; payload: string } | null>(null);
  const list = useQuery({
    queryKey: advancedKeys.guestEvents,
    queryFn: async ({ signal }) => {
      await bookingApi.session();
      return advancedApi.guestEvents(signal);
    },
  });
  const submit = useMutation({
    mutationFn: async (body: EventInput) => {
      const payload = JSON.stringify(body);
      if (last.current?.payload !== payload)
        last.current = { key: crypto.randomUUID(), payload };
      const { csrfToken } = await bookingApi.session();
      return advancedApi.submitEvent(body, csrfToken, last.current.key);
    },
    onSuccess: () => {
      last.current = null;
      return client.invalidateQueries({ queryKey: advancedKeys.guestEvents });
    },
  });

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const field = (name: string) => String(fields.get(name) ?? '').trim();
    submit.mutate(
      {
        date: field('date'),
        time: field('time'),
        guests: Number(field('guests')),
        occasion: field('occasion'),
        name: field('name'),
        phone: field('phone'),
        note: field('note'),
      },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <BookingFrame
      title="Đặt tiệc và sự kiện"
      compact
      description="Gửi yêu cầu cho nhóm 10–100 khách. Nhà hàng kiểm tra bàn và phản hồi tại trang này."
    >
      <Panel className="stack">
        <h2>Thông tin buổi tiệc</h2>
        <form className="stack" onSubmit={save}>
          <div className="row">
            <label className="field">
              <span>Ngày tổ chức</span>
              <input
                className="input"
                type="date"
                name="date"
                min={todayAtVenue()}
                required
              />
            </label>
            <label className="field">
              <span>Giờ phục vụ</span>
              <select className="input" name="time" defaultValue="" required>
                <option value="" disabled>
                  Chọn giờ
                </option>
                {TIMES.map((time) => (
                  <option key={time}>{time}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Số khách</span>
              <input
                className="input"
                type="number"
                name="guests"
                min={10}
                max={100}
                defaultValue={10}
                required
              />
            </label>
          </div>
          <label className="field">
            <span>Dịp tổ chức</span>
            <input
              className="input"
              name="occasion"
              maxLength={80}
              placeholder="Sinh nhật, họp mặt…"
              required
            />
          </label>
          <label className="field">
            <span>Tên người liên hệ</span>
            <input
              className="input"
              name="name"
              autoComplete="name"
              maxLength={80}
              required
            />
          </label>
          <label className="field">
            <span>Số điện thoại</span>
            <input
              className="input"
              type="tel"
              name="phone"
              autoComplete="tel"
              minLength={8}
              maxLength={30}
              required
            />
          </label>
          <label className="field">
            <span>Ghi chú</span>
            <textarea className="input" name="note" rows={3} maxLength={200} />
          </label>
          {submit.error && (
            <Notice tone="danger">{submit.error.message}</Notice>
          )}
          {submit.isSuccess && (
            <Notice tone="success">Đã gửi yêu cầu đặt tiệc.</Notice>
          )}
          <button className="button" disabled={submit.isPending}>
            {submit.isPending ? 'Đang gửi…' : 'Gửi yêu cầu đặt tiệc'}
          </button>
        </form>
      </Panel>
      <Panel className="stack">
        <h2>Yêu cầu của bạn</h2>
        {list.isPending || list.isError ? (
          <BookingReadFeedback
            pending={list.isPending}
            title="Tải yêu cầu đặt tiệc"
            error={list.error}
            retry={() => void list.refetch()}
          />
        ) : list.data.items.length === 0 ? (
          <p>Bạn chưa gửi yêu cầu trong phiên này.</p>
        ) : (
          list.data.items.map((item) => (
            <article className="stack" key={item.id}>
              <EventSummary item={item} />
              {item.reservationCode && (
                <Link
                  to={
                    '/dat-ban/ket-qua?id=' +
                    encodeURIComponent(item.reservationCode)
                  }
                >
                  Xem lượt {item.reservationCode}
                </Link>
              )}
            </article>
          ))
        )}
      </Panel>
    </BookingFrame>
  );
}
