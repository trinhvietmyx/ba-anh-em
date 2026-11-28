import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useOutletContext, useParams } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import type { StaffSession } from '../../api/menu-api';
import { opsBookingKey } from '../../api/operations-api';
import {
  reservationChangesApi,
  type ChangeDecisionInput,
  type ChangeKind,
} from '../../api/reservation-changes-api';
import { OPS_PATHS } from '../../shared/access';
import { displayDate } from '../../shared/model';
import {
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import { ChangeRequestSummary } from '../booking/change-request-summary';
import { liveQuerySettings, OperationsReadError } from './live-ops-shared';

type Decision = {
  id: string;
  kind: ChangeKind;
  status: ChangeDecisionInput['status'];
  version: number;
  reservationVersion: number;
};

export function LiveOpsChanges() {
  const { id = '' } = useParams();
  const staff = useOutletContext<StaffSession>();
  const back = useLocation().state as { listSearch?: string } | null;
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [invalidReason, setInvalidReason] = useState(false);
  const list = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'changes', id],
    queryFn: ({ signal }) => reservationChangesApi.operationsList(id, signal),
  });
  const update = useMutation({
    mutationFn: ({
      changeId,
      body,
    }: {
      changeId: string;
      body: ChangeDecisionInput;
    }) => reservationChangesApi.decide(id, changeId, body, staff.csrfToken),
    onSettled: async () => {
      setDecision(null);
      await queryClient.invalidateQueries({ queryKey: opsBookingKey });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || update.isPending) return;
    const fields = new FormData(event.currentTarget);
    const reason = String(fields.get('reason') ?? '').trim();
    if (decision.status === 'rejected' && !reason) {
      setInvalidReason(true);
      return;
    }
    update.mutate({
      changeId: decision.id,
      body: {
        expectedVersion: decision.version,
        ...(decision.status === 'approved'
          ? {
              status: 'approved',
              expectedReservationVersion: decision.reservationVersion,
            }
          : { status: 'rejected', reason }),
      },
    });
  }

  function choose(
    item: { id: string; kind: ChangeKind; version: number },
    status: Decision['status'],
    reservationVersion: number,
  ) {
    update.reset();
    setInvalidReason(false);
    setDecision({
      id: item.id,
      kind: item.kind,
      version: item.version,
      status,
      reservationVersion,
    });
  }

  const booking = list.data?.reservation;
  return (
    <div className="ops-stack">
      <div className="row">
        <Link
          className="ops-inline-link"
          to={OPS_PATHS.bookings + (back?.listSearch ?? '?changes=pending')}
        >
          Về danh sách đặt chỗ
        </Link>
        <Link
          className="ops-inline-link"
          to={OPS_PATHS.bookings + '/' + encodeURIComponent(id)}
          state={back}
        >
          Xem chi tiết lượt đặt
        </Link>
      </div>
      <PageHead
        title="Yêu cầu đổi/hủy"
        description={
          booking ? 'Mã đặt bàn ' + (booking.code ?? booking.id) : undefined
        }
      />
      {list.isPending ? (
        <Loading label="Đang tải yêu cầu đổi/hủy…" />
      ) : list.isError || !list.data ? (
        <OperationsReadError
          error={list.error}
          retry={() => void list.refetch()}
        />
      ) : (
        <>
          <Panel className="ops-detail-panel">
            <h2>Lịch hiện tại</h2>
            <div className="row">
              <p>
                {displayDate(list.data.reservation.date)} ·{' '}
                {list.data.reservation.time} · {list.data.reservation.guests}{' '}
                khách
              </p>
              <Status kind="booking" value={list.data.reservation.status} />
            </div>
          </Panel>
          {update.isSuccess && (
            <Notice tone="success">Đã lưu quyết định.</Notice>
          )}
          {update.isError && (
            <Notice tone="danger">
              {update.error instanceof ApiServiceError
                ? update.error.message
                : 'Chưa nhận được kết quả. Kiểm tra trạng thái trước khi thử lại.'}
            </Notice>
          )}
          {list.data.items.length === 0 && (
            <Empty title="Lượt đặt chưa có yêu cầu đổi/hủy" />
          )}
          {list.data.items.map((item) => (
            <Panel key={item.id} className="stack ops-detail-panel">
              <ChangeRequestSummary request={item} />
              {item.status === 'pending' && (
                <>
                  {!list.data.canApprove && (
                    <Notice tone="warning">
                      Lượt đặt đã đóng hoặc đã đến giờ phục vụ. Chỉ có thể từ
                      chối yêu cầu.
                    </Notice>
                  )}
                  <div className="row">
                    {list.data.canApprove && (
                      <button
                        className="button"
                        type="button"
                        disabled={update.isPending}
                        onClick={() =>
                          choose(
                            item,
                            'approved',
                            list.data.reservation.version,
                          )
                        }
                      >
                        {item.kind === 'cancel'
                          ? 'Duyệt hủy'
                          : 'Duyệt đổi lịch'}
                      </button>
                    )}
                    <button
                      className="button secondary"
                      type="button"
                      disabled={update.isPending}
                      onClick={() =>
                        choose(item, 'rejected', list.data.reservation.version)
                      }
                    >
                      Từ chối yêu cầu
                    </button>
                  </div>
                </>
              )}
            </Panel>
          ))}
        </>
      )}
      {decision && (
        <Modal
          title={
            decision.status === 'approved'
              ? 'Xác nhận duyệt yêu cầu'
              : 'Từ chối yêu cầu'
          }
          onClose={() => {
            if (!update.isPending) setDecision(null);
          }}
        >
          <form className="stack" onSubmit={submit}>
            {decision.status === 'rejected' ? (
              <label className="field">
                <span>Lý do từ chối</span>
                <textarea
                  className="input"
                  name="reason"
                  rows={3}
                  maxLength={200}
                  required
                  disabled={update.isPending}
                  aria-invalid={invalidReason || undefined}
                  onChange={() => setInvalidReason(false)}
                />
              </label>
            ) : decision.kind === 'cancel' ? (
              <p>
                Bàn sẽ được giải phóng. Nhà hàng xử lý riêng khoản cọc đã xác
                minh.
              </p>
            ) : (
              <p>
                Hệ thống kiểm tra bàn ở lịch mới trước khi thay đổi lượt đặt.
              </p>
            )}
            {invalidReason && (
              <Notice tone="danger">Nhập lý do từ chối.</Notice>
            )}
            <div className="row">
              <button
                className="button"
                type="submit"
                disabled={update.isPending}
              >
                {update.isPending ? 'Đang lưu…' : 'Xác nhận'}
              </button>
              <button
                className="button tertiary"
                type="button"
                disabled={update.isPending}
                onClick={() => setDecision(null)}
              >
                Quay lại
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
