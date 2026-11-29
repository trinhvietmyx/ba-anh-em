import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import {
  advancedApi,
  advancedKeys,
  type EventStatus,
  type ReviewStatus,
} from '../../api/advanced-api';
import { ApiServiceError } from '../../api/contracts';
import type { StaffSession } from '../../api/menu-api';
import { Empty, Loading, Notice, PageHead, Panel } from '../../shared/ui';
import {
  liveQuerySettings,
  OperationsReadError,
} from '../operations/live-ops-shared';
import { EventSummary, eventLabels } from './live-events';
import { ReviewSummary, reviewLabels } from './live-reviews';

function StatusFilter<Status extends string>({
  value,
  labels,
  select,
}: {
  value: Status | '';
  labels: Record<Status, string>;
  select: (value: Status | '') => void;
}) {
  return (
    <label className="field">
      <span>Trạng thái</span>
      <select
        className="input"
        value={value}
        onChange={(event) => select(event.target.value as Status | '')}
      >
        <option value="">Tất cả</option>
        {(Object.keys(labels) as Status[]).map((status) => (
          <option key={status} value={status}>
            {labels[status]}
          </option>
        ))}
      </select>
    </label>
  );
}

function DecisionActions({
  approve,
  decline,
  pending,
  onDecision,
}: {
  approve?: string;
  decline?: string;
  pending: boolean;
  onDecision: (approve: boolean, note: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(false);
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    if (pending || !target) return;
    const accepted = target.value === 'approve';
    if (!accepted && !reason.trim()) {
      setError(true);
      return;
    }
    setError(false);
    onDecision(accepted, reason.trim());
  }
  if (!approve && !decline) return null;
  return (
    <form className="stack" onSubmit={send}>
      <label className="field">
        <span>Phản hồi cho khách</span>
        <textarea
          className="input"
          disabled={pending}
          maxLength={200}
          rows={2}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setError(false);
          }}
        />
      </label>
      {error && (
        <Notice tone="danger">Nhập lý do trước khi từ chối hoặc ẩn.</Notice>
      )}
      <div className="row">
        {approve && (
          <button className="button" disabled={pending} value="approve">
            {approve}
          </button>
        )}
        {decline && (
          <button
            className="button secondary"
            disabled={pending}
            value="decline"
          >
            {decline}
          </button>
        )}
      </div>
    </form>
  );
}

function ListFeedback({
  pending,
  error,
  retry,
  children,
}: {
  pending: boolean;
  error: Error | null;
  retry: () => void;
  children: ReactNode;
}) {
  if (pending) return <Loading label="Đang tải yêu cầu…" />;
  if (error) return <OperationsReadError error={error} retry={retry} />;
  return children;
}

export function LiveEventOperations() {
  const [status, setStatus] = useState<EventStatus | ''>('pending');
  const staff = useOutletContext<StaffSession>();
  const client = useQueryClient();
  const list = useQuery({
    ...liveQuerySettings,
    queryKey: [...advancedKeys.staffEvents, status],
    queryFn: ({ signal }) => advancedApi.staffEvents(status, signal),
  });
  const decide = useMutation({
    mutationFn: ({
      id,
      expectedVersion,
      accepted,
      note,
    }: {
      id: string;
      expectedVersion: number;
      accepted: boolean;
      note: string;
    }) =>
      advancedApi.decideEvent(
        id,
        { status: accepted ? 'accepted' : 'declined', expectedVersion, note },
        staff.csrfToken,
      ),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: advancedKeys.staffEvents }),
        client.invalidateQueries({ queryKey: advancedKeys.guestEvents }),
      ]),
    onError: (error) => {
      if (
        error instanceof ApiServiceError &&
        error.code === 'EVENT_VERSION_CONFLICT'
      )
        void list.refetch();
    },
  });

  return (
    <div className="ops-stack">
      <PageHead
        title="Yêu cầu đặt tiệc"
        description="Duyệt để kiểm tra và phân đủ bàn cho cả nhóm."
      />
      <div className="row">
        <StatusFilter value={status} labels={eventLabels} select={setStatus} />
      </div>
      {decide.error && <Notice tone="danger">{decide.error.message}</Notice>}
      {decide.isSuccess && (
        <Notice tone="success">Đã lưu kết quả xử lý tiệc.</Notice>
      )}
      <ListFeedback
        pending={list.isPending}
        error={list.error}
        retry={() => void list.refetch()}
      >
        {list.data?.items.length ? (
          list.data.items.map((item) => (
            <Panel
              className="stack ops-detail-panel"
              key={item.id + ':' + item.version}
            >
              <EventSummary item={item} />
              <p>
                {item.name} · {item.phone}
              </p>
              {item.reservationCode && (
                <Link
                  to={
                    '/van-hanh/dat-cho?q=' +
                    encodeURIComponent(item.reservationCode)
                  }
                >
                  Tìm lượt {item.reservationCode}
                </Link>
              )}
              {item.status === 'pending' && (
                <DecisionActions
                  approve="Duyệt tiệc"
                  decline="Từ chối tiệc"
                  pending={decide.isPending}
                  onDecision={(accepted, note) =>
                    decide.mutate({
                      id: item.id,
                      expectedVersion: item.version,
                      accepted,
                      note,
                    })
                  }
                />
              )}
            </Panel>
          ))
        ) : (
          <Empty title="Không có yêu cầu đặt tiệc" />
        )}
      </ListFeedback>
    </div>
  );
}

export function LiveReviewOperations() {
  const [status, setStatus] = useState<ReviewStatus | ''>('pending');
  const staff = useOutletContext<StaffSession>();
  const client = useQueryClient();
  const list = useQuery({
    ...liveQuerySettings,
    queryKey: [...advancedKeys.staffReviews, status],
    queryFn: ({ signal }) => advancedApi.staffReviews(status, signal),
  });
  const decide = useMutation({
    mutationFn: ({
      id,
      expectedVersion,
      accepted,
      note,
    }: {
      id: string;
      expectedVersion: number;
      accepted: boolean;
      note: string;
    }) =>
      advancedApi.moderateReview(
        id,
        { status: accepted ? 'published' : 'declined', expectedVersion, note },
        staff.csrfToken,
      ),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: advancedKeys.staffReviews }),
        client.invalidateQueries({ queryKey: advancedKeys.publicReviews }),
      ]),
    onError: (error) => {
      if (
        error instanceof ApiServiceError &&
        error.code === 'REVIEW_VERSION_CONFLICT'
      )
        void list.refetch();
    },
  });
  return (
    <div className="ops-stack">
      <PageHead
        title="Quản lý đánh giá"
        description="Kiểm tra nội dung trước khi hiển thị trên website."
      />
      <div className="row">
        <StatusFilter value={status} labels={reviewLabels} select={setStatus} />
      </div>
      {decide.error && <Notice tone="danger">{decide.error.message}</Notice>}
      {decide.isSuccess && (
        <Notice tone="success">Đã lưu kết quả kiểm duyệt.</Notice>
      )}
      <ListFeedback
        pending={list.isPending}
        error={list.error}
        retry={() => void list.refetch()}
      >
        {list.data?.items.length ? (
          list.data.items.map((item) => (
            <Panel
              className="stack ops-detail-panel"
              key={item.id + ':' + item.version}
            >
              <h3>
                {item.reservationCode} · {reviewLabels[item.status]}
              </h3>
              <ReviewSummary review={item} />
              {item.decisionNote && (
                <p>Phản hồi trước đó: {item.decisionNote}</p>
              )}
              <DecisionActions
                approve={item.status === 'published' ? undefined : 'Công bố'}
                decline={item.status === 'declined' ? undefined : 'Ẩn đánh giá'}
                pending={decide.isPending}
                onDecision={(accepted, note) =>
                  decide.mutate({
                    id: item.id,
                    expectedVersion: item.version,
                    accepted,
                    note,
                  })
                }
              />
            </Panel>
          ))
        ) : (
          <Empty title="Không có đánh giá trong bộ lọc này" />
        )}
      </ListFeedback>
    </div>
  );
}
