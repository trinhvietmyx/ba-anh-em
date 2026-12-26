import { useState, type FormEvent } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  Link,
  useLocation,
  useOutletContext,
  useParams,
  useSearchParams,
} from 'react-router';
import { ChevronRight, Grid2X2, Search } from 'lucide-react';
import type { StaffSession } from '../../api/menu-api';
import {
  operationsApi,
  opsBookingKey,
  type OpsListFilter,
  type OpsReservation,
  type ServiceEventInput,
} from '../../api/operations-api';
import { OPS_PATHS } from '../../shared/access';
import { displayDate, money, todayAtVenue } from '../../shared/model';
import {
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import {
  bookingLabels,
  DateField,
  SummaryFields,
  TimeField,
  validDate,
  validTime,
} from './operations-fields';
import {
  liveQuerySettings,
  liveTimes,
  OperationsReadError,
  OperationsRefreshError,
  permissionError,
  tableReference,
  transientReadError,
  useOpsWrite,
} from './live-ops-shared';

const { bookings: bookingsPath, floor: floorPath } = OPS_PATHS;
const sourceLabels: Record<string, string> = {
  web: 'Website',
  chat: 'Trợ lý AI',
  staff: 'Nhân sự',
};

export function LiveOpsList() {
  const [params, setParams] = useSearchParams();
  const dateParam = params.get('date') ?? todayAtVenue();
  const date = validDate(dateParam) ? dateParam : '';
  const rawTime = params.get('time') ?? '';
  const time = validTime(rawTime) ? rawTime : '';
  const rawStatus = params.get('status') ?? '';
  const status = Object.hasOwn(bookingLabels, rawStatus)
    ? (rawStatus as OpsListFilter['status'])
    : undefined;
  const q = (params.get('q') ?? '').trim().slice(0, 64);
  const location = useLocation();
  const staff = useOutletContext<StaffSession>();
  const mayManageChanges = staff.permissions.includes(
    'reservations.write_changes',
  );
  const pendingChanges =
    mayManageChanges && params.get('changes') === 'pending';
  const filters = {
    date: q || pendingChanges ? undefined : date,
    time: pendingChanges ? undefined : time,
    status: pendingChanges ? undefined : status,
    hasPendingChange: pendingChanges || undefined,
    q,
  };
  const list = useInfiniteQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'list', filters],
    enabled: Boolean(date || q || pendingChanges),
    refetchInterval: pendingChanges ? 30_000 : false,
    initialPageParam: '',
    queryFn: ({ signal, pageParam }) =>
      operationsApi.list({ ...filters, cursor: pageParam }, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value || name === 'date') next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilter(
      'q',
      String(new FormData(event.currentTarget).get('q') ?? '').trim(),
    );
  }
  return (
    <div className="ops-stack">
      <PageHead
        title="Đặt chỗ"
        description="Tìm theo mã hoặc lọc theo ngày, giờ và trạng thái."
        action={
          staff.permissions.includes('floorplan.read') && (
            <Link
              className="button secondary"
              to={`${floorPath}?${new URLSearchParams({ date, ...(time && { time }) })}`}
            >
              <Grid2X2 size={17} aria-hidden="true" /> Sơ đồ bàn
            </Link>
          )
        }
      />
      <div className="ops-filters" role="group" aria-label="Bộ lọc lượt đặt">
        {mayManageChanges && (
          <button
            className={`button ops-filter-toggle${pendingChanges ? '' : ' secondary'}`}
            type="button"
            aria-pressed={pendingChanges}
            onClick={() =>
              setFilter('changes', pendingChanges ? '' : 'pending')
            }
          >
            Yêu cầu đổi/hủy đang chờ
          </button>
        )}
        {!pendingChanges && (
          <>
            <DateField
              value={date}
              onChange={(value) => setFilter('date', value)}
            />
            <TimeField
              value={time}
              onChange={(value) => setFilter('time', value)}
              all
              allowCustom
              options={liveTimes}
            />
            <label className="field ops-field">
              <span>Trạng thái</span>
              <select
                className="input"
                value={status ?? ''}
                onChange={(event) => setFilter('status', event.target.value)}
              >
                <option value="">Tất cả trạng thái</option>
                {Object.entries(bookingLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <form onSubmit={search} className="ops-search-form">
          <label className="field ops-field">
            <span>Mã đặt chỗ</span>
            <span className="ops-search">
              <Search size={16} aria-hidden="true" />
              <input
                key={q}
                className="input"
                type="search"
                name="q"
                maxLength={64}
                defaultValue={q}
              />
            </span>
          </label>
          <button className="button secondary" type="submit">
            Tìm theo mã
          </button>
        </form>
      </div>
      {!date && !q && !pendingChanges ? (
        <Empty title="Chọn ngày để xem lượt đặt" />
      ) : list.isPending ? (
        <Loading label="Đang tải lượt đặt…" />
      ) : list.isError &&
        (!list.isFetchNextPageError || permissionError(list.error)) ? (
        <OperationsReadError
          error={list.error}
          retry={() => void list.refetch()}
        />
      ) : (
        <section
          className="ops-table-panel"
          aria-labelledby="ops-live-bookings"
        >
          <div className="ops-results-head">
            <h2 id="ops-live-bookings">
              {pendingChanges
                ? 'Yêu cầu đang chờ'
                : q
                  ? 'Kết quả tìm theo mã'
                  : displayDate(date)}
            </h2>
            <span role="status">{items.length} lượt đặt</span>
          </div>
          {!items.length ? (
            <Empty
              title={
                pendingChanges
                  ? 'Không có yêu cầu đang chờ'
                  : 'Không tìm thấy lượt đặt'
              }
              action={
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setParams({}, { replace: true })}
                >
                  Đặt lại bộ lọc
                </button>
              }
            />
          ) : (
            <table className="ops-table ops-responsive-table">
              <thead>
                <tr>
                  {[
                    'Mã lượt',
                    'Dùng bữa',
                    'Số khách',
                    'Đặt chỗ',
                    'Kênh',
                    'Bố trí',
                  ].map((name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((booking) => (
                  <tr key={booking.id}>
                    <th scope="row">
                      <Link
                        className="ops-table-link"
                        to={`${bookingsPath}/${encodeURIComponent(booking.id)}${pendingChanges ? '/doi-huy' : ''}`}
                        state={{ listSearch: location.search }}
                      >
                        {booking.code ?? booking.id}
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    </th>
                    <td data-label="Dùng bữa">
                      <span className="ops-time">{booking.time}</span>
                      {(q || pendingChanges) && (
                        <small>{displayDate(booking.date)}</small>
                      )}
                    </td>
                    <td data-label="Số khách">{booking.guests} khách</td>
                    <td data-label="Đặt chỗ">
                      <Status kind="booking" value={booking.status} />
                    </td>
                    <td data-label="Kênh">{sourceLabels[booking.source]}</td>
                    <td data-label="Bố trí">{tableReference(booking)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {list.isFetchNextPageError && (
            <Notice tone="danger">Chưa tải được các lượt tiếp theo.</Notice>
          )}
          {list.hasNextPage && (
            <button
              className="button secondary ops-retry"
              type="button"
              disabled={list.isFetching}
              onClick={() => void list.fetchNextPage()}
            >
              Tải thêm lượt
            </button>
          )}
        </section>
      )}
    </div>
  );
}

const actionLabels: Record<ServiceEventInput['action'], string> = {
  confirm: 'Xác nhận lượt',
  reject: 'Từ chối lượt đặt',
  mark_arrived: 'Ghi nhận khách đã đến',
  complete: 'Hoàn tất phục vụ',
  mark_no_show: 'Ghi nhận khách không đến',
  cancel: 'Hủy lượt đặt',
};
const historyLabels: Record<string, string> = {
  reservation_created: 'Tạo lượt đặt',
  event_accepted: 'Đã duyệt và phân bàn cho tiệc',
  preorder_updated: 'Cập nhật món đặt trước',
  preorder_replaced: 'Cập nhật món đặt trước',
  allocation_changed: 'Đổi bàn',
  allocation_replaced: 'Đổi bàn',
  kitchen_updated: 'Cập nhật trạng thái bếp',
  hold_expired: 'Hết hạn giữ bàn',
  deposit_verified: 'Đã đối chiếu tiền cọc',
  deposit_exception: 'Khoản cọc cần xử lý',
  change_requested: 'Khách yêu cầu đổi/hủy',
  cancel_approved: 'Đã duyệt hủy đặt bàn',
  cancel_rejected: 'Đã từ chối hủy đặt bàn',
  reschedule_approved: 'Đã duyệt đổi lịch',
  reschedule_rejected: 'Đã từ chối đổi lịch',
  ...actionLabels,
};
const eventDateFormat = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function LiveOpsDetail() {
  const { id = '' } = useParams();
  const staff = useOutletContext<StaffSession>();
  const back = useLocation().state as { listSearch?: string } | null;
  const detail = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'detail', id],
    refetchInterval: 30_000,
    queryFn: ({ signal }) => operationsApi.detail(id, signal),
  });
  return (
    <div className="ops-stack">
      <Link
        to={bookingsPath + (back?.listSearch ?? '')}
        className="ops-inline-link"
      >
        Về danh sách đặt chỗ
      </Link>
      {detail.isPending ? (
        <Loading label="Đang tải chi tiết lượt đặt…" />
      ) : !detail.data ||
        (detail.isError && !transientReadError(detail.error)) ? (
        <OperationsReadError
          error={detail.error}
          retry={() => void detail.refetch()}
        />
      ) : (
        <>
          {detail.isError && (
            <OperationsRefreshError retry={() => void detail.refetch()} />
          )}
          <ReservationDetail
            key={id}
            booking={detail.data}
            staff={staff}
            refreshFailed={detail.isError}
          />
          {staff.permissions.includes('reservations.write_changes') && (
            <div>
              <Link
                className="button secondary"
                to={`${bookingsPath}/${encodeURIComponent(id)}/doi-huy`}
                state={{ listSearch: back?.listSearch }}
              >
                Xem yêu cầu đổi/hủy
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ReservationDetail({
  booking,
  staff,
  refreshFailed,
}: {
  booking: OpsReservation;
  staff: StaffSession;
  refreshFailed: boolean;
}) {
  const [decision, setDecision] = useState<ServiceEventInput | null>(null);
  const [saved, setSaved] = useState('');
  const write = useOpsWrite((body: ServiceEventInput, key) =>
    operationsApi.event(booking.id, body, key, staff.csrfToken),
  );
  const showFloor =
    staff.permissions.includes('floorplan.read') &&
    ['pending', 'confirmed', 'arrived'].includes(booking.status);
  const reasonRequired =
    decision?.action === 'reject' || decision?.action === 'cancel';

  function close() {
    if (!write.busy && !write.uncertain) setDecision(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || (refreshFailed && !write.uncertain)) return;
    const note = new FormData(event.currentTarget).get('note');
    const result = await write.run({
      ...decision,
      ...(typeof note === 'string' && note.trim() ? { note: note.trim() } : {}),
    });
    if (result) {
      setDecision(null);
      setSaved(
        write.uncertain
          ? `Yêu cầu đã được ghi nhận. Trạng thái hiện tại · ${bookingLabels[result.status]}.`
          : `Đã lưu kết quả phục vụ · ${bookingLabels[result.status]}.`,
      );
    }
  }

  return (
    <>
      <PageHead
        title={booking.code ?? booking.id}
        description={`${displayDate(booking.date)} · ${booking.time} · ${booking.guests} khách`}
        action={<Status value={booking.status} kind="booking" />}
      />
      {saved && <Notice tone="success">{saved}</Notice>}
      <div className="ops-detail-grid">
        <div className="ops-detail-aside ops-stack">
          <Panel className="ops-detail-panel ops-action-panel">
            <h2>Kết quả phục vụ</h2>
            {booking.allowedServiceActions.length ? (
              booking.allowedServiceActions.map((action) => (
                <button
                  key={action}
                  className="button ops-wide"
                  type="button"
                  disabled={refreshFailed}
                  onClick={() => {
                    setSaved('');
                    write.resetError();
                    setDecision({ action, expectedVersion: booking.version });
                  }}
                >
                  {actionLabels[action]}
                </button>
              ))
            ) : (
              <p className="ops-muted">
                {booking.status === 'pending'
                  ? 'Lượt đang chờ xác nhận.'
                  : 'Hiện chưa có thao tác phục vụ khả dụng.'}
              </p>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <h2>Bố trí bàn</h2>
            <p className="ops-data-strong">{tableReference(booking)}</p>
            {showFloor && (
              <Link
                className="ops-inline-link"
                to={`${floorPath}?${new URLSearchParams({
                  date: booking.date,
                  time: booking.time,
                  id: booking.id,
                })}`}
              >
                Mở sơ đồ phân bàn <ChevronRight size={15} aria-hidden="true" />
              </Link>
            )}
          </Panel>
          {booking.deposit && (
            <Panel className="ops-detail-panel">
              <h2>Tiền cọc</h2>
              <p className="ops-data-strong">
                {money(booking.deposit.amountDue)}
              </p>
              <Status value={booking.deposit.status} kind="deposit" />
              <Link
                className="ops-inline-link"
                to={`${OPS_PATHS.deposits}?${new URLSearchParams({
                  id: booking.id,
                  deposit: booking.deposit.id,
                })}`}
              >
                Mở đối chiếu cọc <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </Panel>
          )}
        </div>
        <div className="ops-detail-main ops-stack">
          <Panel className="ops-detail-panel">
            <h2>Thông tin lượt đặt</h2>
            <SummaryFields
              fields={[
                ['Ngày dùng bữa', displayDate(booking.date)],
                ['Khung giờ', booking.time],
                ['Số khách', `${booking.guests} khách`],
                ['Kênh đặt', sourceLabels[booking.source]],
                ...(booking.contact
                  ? ([
                      ['Khách đặt', booking.contact.name],
                      ['Liên hệ', booking.contact.phone],
                    ] as [string, string][])
                  : []),
              ]}
            />
            {booking.contact?.note && (
              <p className="ops-booking-note">
                <strong>Ghi chú</strong>
                <span>{booking.contact.note}</span>
              </p>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <h2>Món đặt trước</h2>
            {booking.kitchenChanged && (
              <Link
                className="ops-inline-link"
                to={`${OPS_PATHS.kitchen}?date=${booking.date}&time=${booking.time}&changes=yes`}
              >
                Xem thay đổi sau chốt tại bếp{' '}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            )}
            {booking.items.length ? (
              <ul className="ops-line-list">
                {booking.items.map((item) => (
                  <li key={item.dishId}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <strong>{money(item.unitPrice * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ops-muted">Chưa có món đặt trước.</p>
            )}
          </Panel>
          {staff.permissions.includes('reservations.read_audit') && (
            <Panel className="ops-detail-panel">
              <h2>Lịch sử cập nhật</h2>
              {booking.history.length ? (
                <ol className="ops-history">
                  {booking.history.map((entry, index) => (
                    <li key={`${entry.occurredAt}-${index}`}>
                      {historyLabels[entry.type] ?? entry.type} ·{' '}
                      {entry.actorLabel ??
                        (entry.source === 'system'
                          ? 'Hệ thống'
                          : (sourceLabels[entry.source as 'web' | 'chat'] ??
                            entry.source))}
                      {' · '}
                      {eventDateFormat.format(new Date(entry.occurredAt))}
                      {entry.note && <p>{entry.note}</p>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="ops-muted">Chưa có cập nhật.</p>
              )}
            </Panel>
          )}
        </div>
      </div>
      {decision && (
        <Modal
          className="ops-confirm-dialog"
          title={actionLabels[decision.action]}
          onClose={close}
        >
          <form className="ops-stack" onSubmit={(event) => void submit(event)}>
            <p>
              {booking.code ?? booking.id} · {booking.time} · {booking.guests}{' '}
              khách
            </p>
            {decision.action === 'mark_no_show' && (
              <label className="ops-check">
                <input
                  type="checkbox"
                  required
                  checked={decision.confirmNoShow ?? false}
                  disabled={write.busy || write.uncertain}
                  onChange={(event) =>
                    setDecision({
                      ...decision,
                      confirmNoShow: event.target.checked,
                    })
                  }
                />
                <span>Đã hết khung phục vụ và khách vẫn chưa đến.</span>
              </label>
            )}
            <label className="field ops-field">
              <span>{reasonRequired ? 'Lý do' : 'Ghi chú'}</span>
              <textarea
                className="input"
                name="note"
                maxLength={200}
                required={reasonRequired}
                readOnly={write.busy || write.uncertain}
              />
            </label>
            {write.error && <Notice tone="danger">{write.error}</Notice>}
            <div className="ops-dialog-actions">
              <button
                className="button secondary"
                type="button"
                disabled={write.busy || write.uncertain}
                onClick={close}
              >
                Quay lại
              </button>
              <button
                className="button"
                type="submit"
                disabled={
                  write.busy ||
                  (refreshFailed && !write.uncertain) ||
                  (decision.action === 'mark_no_show' &&
                    !decision.confirmNoShow)
                }
              >
                {write.uncertain ? 'Gửi lại cùng yêu cầu' : 'Xác nhận kết quả'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
