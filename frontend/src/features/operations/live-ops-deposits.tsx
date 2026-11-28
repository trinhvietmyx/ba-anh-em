import { useState, type FormEvent } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import type { StaffSession } from '../../api/menu-api';
import {
  depositsApi,
  opsDepositKey,
  type DepositListFilter,
  type OpsDeposit,
  type ReconciliationInput,
} from '../../api/deposits-api';
import { OPS_PATHS } from '../../shared/access';
import { displayDate, money } from '../../shared/model';
import {
  Empty,
  Loading,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import {
  liveQuerySettings,
  OperationsReadError,
  OperationsRefreshError,
  transientReadError,
  useOpsWrite,
} from './live-ops-shared';
import { SummaryFields } from './operations-fields';

const statuses = [
  ['open', 'Chưa hoàn tất'],
  ['all', 'Tất cả'],
  ['pending', 'Đang chờ'],
  ['verified', 'Đã xác minh'],
  ['exception', 'Cần xử lý'],
  ['expired', 'Hết hạn'],
  ['review', 'Đang đối chiếu'],
] as const;
const formatTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'medium',
});

export function LiveOpsDeposits() {
  const [params, setParams] = useSearchParams();
  const initial = params.get('status');
  const status = (statuses.find(([value]) => value === initial)?.[0] ??
    'open') satisfies DepositListFilter['status'];
  const reservationId = params.get('id') ?? '';
  const selected = params.get('deposit') ?? '';
  const queue = useInfiniteQuery({
    ...liveQuerySettings,
    initialPageParam: '',
    queryKey: [...opsDepositKey, status, reservationId],
    queryFn: ({ signal, pageParam }) =>
      depositsApi.list({ status, reservationId, cursor: pageParam }, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: !selected,
  });
  function filter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  if (selected)
    return (
      <div className="ops-stack">
        <button
          type="button"
          className="button secondary ops-retry"
          onClick={() => filter('deposit', '')}
        >
          Về danh sách tiền cọc
        </button>
        <DepositDetail key={selected} id={selected} />
      </div>
    );
  const items = queue.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <div className="ops-stack">
      <PageHead
        title="Đối chiếu cọc"
        description={
          reservationId
            ? `Lượt ${reservationId}`
            : 'Theo dõi khoản cọc VietQR theo trạng thái.'
        }
      />
      <div className="ops-filters" role="group" aria-label="Bộ lọc tiền cọc">
        <label className="field ops-field">
          <span>Trạng thái cọc</span>
          <select
            className="input"
            value={status}
            onChange={(event) => filter('status', event.target.value)}
          >
            {statuses.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {reservationId && (
          <button
            className="button secondary ops-filter-reset"
            type="button"
            onClick={() => filter('id', '')}
          >
            Xem mọi lượt
          </button>
        )}
      </div>
      {queue.isPending ? (
        <Loading label="Đang tải các khoản cọc…" />
      ) : !queue.data || (queue.isError && !transientReadError(queue.error)) ? (
        <OperationsReadError
          error={queue.error}
          retry={() => void queue.refetch()}
        />
      ) : (
        <div className="ops-table-panel">
          <div className="ops-results-head">
            <h2>Danh sách khoản cọc</h2>
            <span role="status">{items.length} khoản đang hiển thị</span>
          </div>
          {queue.isRefetchError && (
            <OperationsRefreshError retry={() => void queue.refetch()} />
          )}
          {items.length ? (
            <table className="ops-table ops-responsive-table ops-money-table">
              <thead>
                <tr>
                  {[
                    'Mã lượt',
                    'Dùng bữa',
                    'Tiền cọc',
                    'Đã ghi nhận',
                    'Trạng thái',
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <button
                        className="ops-table-link"
                        type="button"
                        onClick={() => filter('deposit', item.id)}
                      >
                        {item.reservationCode ?? item.reservationId}
                      </button>
                    </th>
                    <td data-label="Dùng bữa">
                      {item.time} · {displayDate(item.date)}
                    </td>
                    <td data-label="Tiền cọc">{money(item.amountDue)}</td>
                    <td data-label="Đã ghi nhận">
                      {item.amountReceived === null
                        ? '—'
                        : money(item.amountReceived)}
                    </td>
                    <td data-label="Trạng thái">
                      <Status value={item.status} kind="deposit" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty title="Không có khoản cọc phù hợp" />
          )}
          {queue.isFetchNextPageError && (
            <Notice tone="danger">
              Chưa tải được các khoản cọc tiếp theo.
            </Notice>
          )}
          {queue.hasNextPage && (
            <button
              className="button secondary ops-retry"
              type="button"
              disabled={queue.isFetching}
              onClick={() => void queue.fetchNextPage()}
            >
              {queue.isFetchingNextPage
                ? 'Đang tải thêm…'
                : 'Tải thêm khoản cọc'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function DepositDetail({ id }: { id: string }) {
  const staff = useOutletContext<StaffSession>();
  const detail = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsDepositKey, 'detail', id],
    queryFn: ({ signal }) => depositsApi.ops(id, signal),
  });
  if (detail.isPending) return <Loading label="Đang tải khoản cọc…" />;
  if (!detail.data || (detail.isError && !transientReadError(detail.error)))
    return (
      <OperationsReadError
        error={detail.error}
        retry={() => void detail.refetch()}
      />
    );
  return (
    <>
      {detail.isError && (
        <OperationsRefreshError retry={() => void detail.refetch()} />
      )}
      <ReconciliationWorkspace
        deposit={detail.data}
        staff={staff}
        refreshFailed={detail.isError}
      />
    </>
  );
}

function ReconciliationWorkspace({
  deposit,
  staff,
  refreshFailed,
}: {
  deposit: OpsDeposit;
  staff: StaffSession;
  refreshFailed: boolean;
}) {
  const [selection, setSelection] = useState<{
    decision: ReconciliationInput['decision'];
    version: number;
  } | null>(null);
  const [feedback, setFeedback] = useState('');
  const write = useOpsWrite((body: ReconciliationInput, key) =>
    depositsApi.reconcile(deposit.id, body, key, staff.csrfToken),
  );
  const mayWrite = staff.permissions.includes('deposits.reconcile');
  const noLongerCurrent = Boolean(
    selection && selection.version !== deposit.version && !write.uncertain,
  );
  function choose(decision: ReconciliationInput['decision']) {
    setFeedback('');
    write.resetError();
    setSelection({ decision, version: deposit.version });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selection || noLongerCurrent || (refreshFailed && !write.uncertain))
      return;
    const fields = new FormData(event.currentTarget);
    const field = (name: string) => String(fields.get(name) ?? '').trim();
    const { decision, version: expectedVersion } = selection;
    const note = field('note');
    const time = field('transferredAt');
    const request: ReconciliationInput =
      decision === 'match'
        ? {
            decision,
            expectedVersion,
            ...(note ? { note } : {}),
            evidence: {
              transactionId: field('transactionId').toUpperCase(),
              transferContent: field('transferContent'),
              amountReceived: Number(field('amountReceived')),
              transferredAt:
                (time.length === 16 ? time + ':00' : time) + '+07:00',
            },
          }
        : {
            decision,
            expectedVersion,
            note,
            ...(field('reportedAmount')
              ? {
                  observation: {
                    reportedAmount: Number(field('reportedAmount')),
                  },
                }
              : {}),
          };
    const result = await write.run(request);
    if (result) {
      setSelection(null);
      setFeedback(
        result.status === 'verified'
          ? 'Đã xác minh cọc và xác nhận lượt đặt.'
          : 'Đã ghi khoản cọc cần xử lý.',
      );
    }
  }
  return (
    <>
      <PageHead
        title={`Tiền cọc · ${deposit.reservationCode ?? deposit.reservationId}`}
        action={<Status value={deposit.status} kind="deposit" />}
      />
      {feedback && <Notice tone="success">{feedback}</Notice>}
      <div className="ops-detail-grid">
        <Panel className="ops-detail-panel ops-detail-aside">
          <h2>Thông tin đối chiếu</h2>
          <SummaryFields
            fields={[
              ['Nội dung chuyển khoản', deposit.reference],
              ['Số tiền cọc', money(deposit.amountDue)],
              ['Hạn chuyển', formatTime.format(new Date(deposit.expiresAt))],
              [
                'Đã ghi nhận',
                deposit.amountReceived === null
                  ? 'Chưa có giao dịch đối chiếu'
                  : money(deposit.amountReceived),
              ],
              [
                'Bàn hiện tại',
                deposit.reservationContext?.tableCodes.join(', ') ||
                  'Chưa có bàn',
              ],
            ]}
          />
          {deposit.late && (
            <Notice tone="warning">
              Khoản cọc đến trễ hoặc bàn đã được giải phóng.
            </Notice>
          )}
          {Boolean(deposit.reservationContext?.reassignedTableCodes.length) && (
            <p className="ops-muted">
              Bàn đã được cấp cho lượt khác ·{' '}
              {deposit.reservationContext?.reassignedTableCodes.join(', ')}
            </p>
          )}
          {staff.permissions.includes('reservations.read') && (
            <Link
              className="ops-inline-link"
              to={`${OPS_PATHS.bookings}/${encodeURIComponent(deposit.reservationId)}`}
            >
              Mở lượt đặt
            </Link>
          )}
        </Panel>
        <div className="ops-detail-main ops-stack">
          {mayWrite && (deposit.allowedDecisions.length > 0 || selection) && (
            <Panel className="ops-detail-panel">
              <h2>Đối chiếu sao kê mẫu</h2>
              {!selection && (
                <div className="ops-dialog-actions">
                  {deposit.allowedDecisions.map((decision) => (
                    <button
                      key={decision}
                      className="button secondary"
                      type="button"
                      disabled={refreshFailed}
                      onClick={() => choose(decision)}
                    >
                      {decision === 'match'
                        ? 'Đối chiếu giao dịch'
                        : 'Ghi nhận sai lệch'}
                    </button>
                  ))}
                </div>
              )}
              {selection && (
                <form
                  className="ops-stack"
                  onSubmit={(event) => void save(event)}
                >
                  <fieldset
                    className="ops-stack"
                    disabled={write.busy || write.uncertain}
                  >
                    {selection.decision === 'match' ? (
                      <>
                        <label className="field ops-field">
                          <span>Mã giao dịch trên sao kê</span>
                          <input
                            name="transactionId"
                            className="input"
                            maxLength={80}
                            required
                          />
                        </label>
                        <label className="field ops-field">
                          <span>Giờ chuyển trên sao kê (giờ Việt Nam)</span>
                          <input
                            name="transferredAt"
                            className="input"
                            type="datetime-local"
                            step="1"
                            required
                          />
                        </label>
                        <label className="field ops-field">
                          <span>Số tiền nhận trên sao kê (₫)</span>
                          <input
                            name="amountReceived"
                            className="input"
                            type="number"
                            min="1"
                            max="9999999999999"
                            required
                          />
                        </label>
                        <label className="field ops-field">
                          <span>Nội dung thực tế trên sao kê</span>
                          <input
                            name="transferContent"
                            className="input"
                            maxLength={300}
                            required
                          />
                        </label>
                      </>
                    ) : (
                      <label className="field ops-field">
                        <span>Số tiền quan sát được (₫)</span>
                        <input
                          name="reportedAmount"
                          className="input"
                          type="number"
                          min="0"
                          max="9999999999999"
                        />
                      </label>
                    )}
                    <label className="field ops-field">
                      <span>
                        {selection.decision === 'match'
                          ? 'Ghi chú'
                          : 'Lý do cần xử lý'}
                      </span>
                      <textarea
                        name="note"
                        className="input"
                        maxLength={300}
                        required={selection.decision === 'flag_exception'}
                      />
                    </label>
                  </fieldset>
                  {write.error && <Notice tone="danger">{write.error}</Notice>}
                  {noLongerCurrent && (
                    <Notice tone="warning">
                      Khoản cọc đã thay đổi. Mở lại biểu mẫu để kiểm tra phiên
                      bản mới.
                    </Notice>
                  )}
                  <div className="ops-dialog-actions">
                    <button
                      type="button"
                      className="button secondary"
                      disabled={write.busy || write.uncertain}
                      onClick={() => setSelection(null)}
                    >
                      Quay lại
                    </button>
                    <button
                      type="submit"
                      className="button"
                      disabled={
                        write.busy ||
                        noLongerCurrent ||
                        (refreshFailed && !write.uncertain)
                      }
                    >
                      {write.uncertain
                        ? 'Gửi lại cùng yêu cầu'
                        : 'Lưu đối chiếu'}
                    </button>
                  </div>
                </form>
              )}
            </Panel>
          )}
          {deposit.latestEvidence && (
            <Panel className="ops-detail-panel">
              <h2>Giao dịch đã đối chiếu</h2>
              <SummaryFields
                fields={[
                  ['Mã giao dịch', deposit.latestEvidence.transactionId],
                  [
                    'Giờ chuyển',
                    formatTime.format(
                      new Date(deposit.latestEvidence.transferredAt),
                    ),
                  ],
                  ['Nguồn', deposit.latestEvidence.sourceLabel],
                  ['Nội dung', deposit.latestEvidence.transferContent],
                ]}
              />
            </Panel>
          )}
          {deposit.latestObservation && (
            <Notice tone="warning">
              Quan sát khi báo sai lệch{' '}
              {deposit.latestObservation.reportedAmount === undefined
                ? ''
                : money(deposit.latestObservation.reportedAmount)}
            </Notice>
          )}
          {deposit.history.length > 0 && (
            <Panel className="ops-detail-panel">
              <h2>Lịch sử đối chiếu</h2>
              <ol className="ops-history">
                {deposit.history.map((entry, index) => (
                  <li key={`${entry.occurredAt}-${index}`}>
                    {entry.decision === 'matched'
                      ? 'Đã đối chiếu'
                      : 'Cần xử lý'}{' '}
                    · {entry.actorLabel} ·{' '}
                    {formatTime.format(new Date(entry.occurredAt))}
                    {entry.note && <p>{entry.note}</p>}
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
