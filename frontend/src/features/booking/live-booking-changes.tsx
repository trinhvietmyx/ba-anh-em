import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  bookingApi,
  guestBookingKey,
  type SavedBooking,
} from '../../api/booking-api';
import { ApiServiceError } from '../../api/contracts';
import {
  guestChangesKey,
  reservationChangesApi,
  type ChangeKind,
  type CreateChangeInput,
} from '../../api/reservation-changes-api';
import { TIMES, todayAtVenue } from '../../shared/model';
import { Loading, Notice, Panel } from '../../shared/ui';
import { ChangeRequestSummary } from './change-request-summary';

export function LiveBookingChanges({ booking }: { booking: SavedBooking }) {
  const code = booking.id;
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ChangeKind | null>(null);
  const [invalidReason, setInvalidReason] = useState(false);
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  const list = useQuery({
    queryKey: guestChangesKey(code),
    queryFn: ({ signal }) => reservationChangesApi.guestList(code, signal),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.items.some(({ status }) => status === 'pending')
        ? 15_000
        : false,
  });
  const refreshBooking = () =>
    queryClient.invalidateQueries({ queryKey: guestBookingKey(code) });
  const request = useMutation({
    mutationFn: async (body: CreateChangeInput) => {
      const signature = JSON.stringify(body);
      const key =
        attempt.current?.signature === signature
          ? attempt.current.key
          : crypto.randomUUID();
      attempt.current = { signature, key };
      const session = await bookingApi.session();
      return reservationChangesApi.create(code, body, key, session.csrfToken);
    },
    onSuccess: () => {
      attempt.current = null;
      setKind(null);
    },
    onSettled: async () => {
      await Promise.all([list.refetch(), refreshBooking()]);
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (kind === null || request.isPending || !list.data?.canRequest) return;
    const fields = new FormData(event.currentTarget);
    const reason = String(fields.get('reason') ?? '').trim();
    if (!reason) {
      setInvalidReason(true);
      return;
    }
    request.mutate({
      reason,
      expectedVersion: booking.version,
      ...(kind === 'reschedule'
        ? {
            kind,
            date: String(fields.get('date')),
            time: String(fields.get('time')),
            guests: Number(fields.get('guests')),
          }
        : { kind }),
    });
  }

  const items = list.data?.items ?? [];
  const approvedCancellation = items.some(
    ({ kind, status }) => kind === 'cancel' && status === 'approved',
  );
  if (list.data && items.length === 0 && !list.data.canRequest) return null;

  return (
    <Panel className="stack">
      <h2>Đổi lịch hoặc hủy đặt bàn</h2>
      {list.isPending && <Loading label="Đang tải yêu cầu…" />}
      {list.isError && (
        <Notice tone="danger">
          Chưa tải được yêu cầu.{' '}
          <button
            className="button tertiary"
            type="button"
            onClick={() => void list.refetch()}
          >
            Thử lại
          </button>
        </Notice>
      )}
      {request.isError && (
        <Notice tone="danger">
          {request.error instanceof ApiServiceError
            ? request.error.message
            : 'Chưa gửi được yêu cầu. Vui lòng thử lại.'}
        </Notice>
      )}
      {items.map((item) => (
        <article key={item.id} className="stack">
          <ChangeRequestSummary request={item} />
        </article>
      ))}
      {approvedCancellation && booking.deposit?.status === 'verified' && (
        <Notice>
          Liên hệ nhà hàng để được hỗ trợ xử lý khoản cọc đã xác minh.
        </Notice>
      )}
      {list.data?.canRequest && !list.isError && (
        <>
          {kind === null ? (
            <div className="row">
              <button
                type="button"
                className="button secondary"
                onClick={() => setKind('reschedule')}
              >
                Yêu cầu đổi lịch
              </button>
              <button
                type="button"
                className="button tertiary"
                onClick={() => setKind('cancel')}
              >
                Yêu cầu hủy đặt bàn
              </button>
            </div>
          ) : (
            <form className="stack" onSubmit={submit}>
              <h3>
                {kind === 'reschedule'
                  ? 'Yêu cầu đổi lịch'
                  : 'Yêu cầu hủy đặt bàn'}
              </h3>
              <p>Lượt đặt chỉ thay đổi sau khi nhà hàng duyệt yêu cầu.</p>
              <fieldset className="stack" disabled={request.isPending}>
                {kind === 'reschedule' && (
                  <div className="row">
                    <label className="field">
                      <span>Ngày mới</span>
                      <input
                        className="input"
                        type="date"
                        name="date"
                        min={todayAtVenue()}
                        defaultValue={booking.date}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Giờ mới</span>
                      <select
                        className="input"
                        name="time"
                        defaultValue={booking.time}
                        required
                      >
                        {TIMES.map((time) => (
                          <option key={time} value={time}>
                            {time}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Số khách</span>
                      <input
                        className="input"
                        type="number"
                        name="guests"
                        min={1}
                        max={100}
                        defaultValue={booking.guests}
                        required
                      />
                    </label>
                  </div>
                )}
                <label className="field">
                  <span>Lý do</span>
                  <textarea
                    className="input"
                    name="reason"
                    maxLength={200}
                    rows={3}
                    required
                    aria-invalid={invalidReason || undefined}
                    onChange={() => setInvalidReason(false)}
                  />
                </label>
                {invalidReason && (
                  <Notice tone="danger">Nhập lý do gửi yêu cầu.</Notice>
                )}
                <div className="row">
                  <button className="button" type="submit">
                    {request.isPending ? 'Đang gửi…' : 'Gửi yêu cầu'}
                  </button>
                  <button
                    className="button tertiary"
                    type="button"
                    onClick={() => {
                      setKind(null);
                      setInvalidReason(false);
                      request.reset();
                    }}
                  >
                    Đóng biểu mẫu
                  </button>
                </div>
              </fieldset>
            </form>
          )}
        </>
      )}
    </Panel>
  );
}
