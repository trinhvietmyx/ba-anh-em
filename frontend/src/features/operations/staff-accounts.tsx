import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserRoundPlus } from 'lucide-react';
import { useOutletContext } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import { menuStaffKey, type StaffSession } from '../../api/menu-api';
import {
  staffAccountsApi,
  staffAccountsKey,
  type AccountDecision,
  type EmployeeAccount,
  type StaffAccountInput,
  type StaffRole,
} from '../../api/staff-accounts-api';
import { STAFF_ROLE_LABELS } from '../../shared/access';
import {
  Badge,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
  Panel,
} from '../../shared/ui';
import { EmployeeAccountForm } from './staff-account-form';
import { StaffRoleEditor } from './staff-role-editor';
import {
  liveQuerySettings,
  OperationsReadError,
  permissionError,
} from './live-ops-shared';

const requestedDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function StaffAccounts() {
  const session = useOutletContext<StaffSession>();
  const queryClient = useQueryClient();
  const accounts = useQuery({
    queryKey: staffAccountsKey,
    queryFn: ({ signal }) => staffAccountsApi.list(signal),
    ...liveQuerySettings,
  });
  const [issuing, setIssuing] = useState(false);
  const [sendingIssue, setSendingIssue] = useState(false);
  const [roleEditor, setRoleEditor] = useState<EmployeeAccount | null>(null);
  const [review, setReview] = useState<{
    id: string;
    name: string;
    decision: AccountDecision;
  } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [feedback, setFeedback] = useState('');

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: staffAccountsKey });
  }

  async function issue(input: StaffAccountInput, role: StaffRole) {
    setSendingIssue(true);
    try {
      await staffAccountsApi.issue(input, role, session.csrfToken);
      setIssuing(false);
      setFeedback('Đã cấp tài khoản. Có thể đăng nhập ngay.');
      await refresh();
    } catch (error) {
      if (permissionError(error))
        void queryClient.invalidateQueries({ queryKey: menuStaffKey });
      throw error;
    } finally {
      setSendingIssue(false);
    }
  }

  async function decide() {
    if (!review || reviewing) return;
    setReviewing(true);
    setReviewError('');
    try {
      await staffAccountsApi.decide(
        review.id,
        review.decision,
        session.csrfToken,
      );
      setFeedback(
        review.decision === 'approve'
          ? 'Đã duyệt. Nhân viên có thể đăng nhập ngay.'
          : 'Đã từ chối yêu cầu.',
      );
      setReview(null);
      await refresh();
    } catch (error) {
      if (permissionError(error))
        void queryClient.invalidateQueries({ queryKey: menuStaffKey });
      if (error instanceof ApiServiceError && error.status === 409) {
        setReview(null);
        setFeedback('Yêu cầu đã thay đổi. Danh sách đã được tải lại.');
        await refresh();
      } else {
        setReviewError(
          error instanceof ApiServiceError && error.status < 500
            ? error.message
            : 'Chưa xử lý được yêu cầu. Vui lòng thử lại.',
        );
      }
    } finally {
      setReviewing(false);
    }
  }

  return (
    <div className="ops-stack">
      <PageHead
        title="Tài khoản"
        description="Cấp tài khoản, duyệt đăng ký và cập nhật vai trò nhân viên."
        action={
          accounts.isSuccess && (
            <button
              className="button"
              type="button"
              onClick={() => setIssuing(true)}
            >
              <UserRoundPlus size={17} aria-hidden="true" /> Cấp tài khoản
            </button>
          )
        }
      />
      {feedback && <Notice>{feedback}</Notice>}
      {accounts.isPending ? (
        <Loading label="Đang tải danh sách tài khoản…" />
      ) : accounts.isError ? (
        <OperationsReadError
          error={accounts.error}
          retry={() => void accounts.refetch()}
        />
      ) : (
        <>
          <Panel className="ops-detail-panel">
            <h2>Chờ duyệt ({accounts.data.pending.length})</h2>
            {accounts.data.pending.length === 0 ? (
              <Empty title="Chưa có yêu cầu đăng ký" />
            ) : (
              <ul className="ops-account-list">
                {accounts.data.pending.map((entry) => (
                  <li key={entry.id}>
                    <div className="ops-account-person">
                      <strong>{entry.displayName}</strong>
                      <span>{entry.username}</span>
                      <time dateTime={entry.requestedAt}>
                        {requestedDate.format(new Date(entry.requestedAt))}
                      </time>
                    </div>
                    <div className="ops-account-actions">
                      <button
                        className="button secondary"
                        type="button"
                        aria-label={`Từ chối ${entry.username}`}
                        onClick={() => {
                          setReviewError('');
                          setReview({
                            id: entry.id,
                            name: entry.displayName,
                            decision: 'reject',
                          });
                        }}
                      >
                        Từ chối
                      </button>
                      <button
                        className="button"
                        type="button"
                        aria-label={`Duyệt ${entry.username}`}
                        onClick={() => {
                          setReviewError('');
                          setReview({
                            id: entry.id,
                            name: entry.displayName,
                            decision: 'approve',
                          });
                        }}
                      >
                        Duyệt
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <h2>Tài khoản nhân viên ({accounts.data.employees.length})</h2>
            {accounts.data.employees.length === 0 ? (
              <Empty title="Chưa có tài khoản nhân viên" />
            ) : (
              <ul className="ops-account-list">
                {accounts.data.employees.map((entry) => (
                  <li key={entry.id}>
                    <div className="ops-account-person">
                      <strong>{entry.displayName}</strong>
                      <span>{entry.username}</span>
                      <span>{STAFF_ROLE_LABELS[entry.role]}</span>
                    </div>
                    <div className="ops-account-actions ops-account-status">
                      <Badge tone={entry.active ? 'success' : 'neutral'}>
                        {entry.active
                          ? 'Đang hoạt động'
                          : entry.status === 'rejected'
                            ? 'Đã từ chối'
                            : 'Ngừng hoạt động'}
                      </Badge>
                      {session.user &&
                        entry.id !== session.user.id &&
                        (entry.status === 'active' ||
                          entry.status === 'inactive') && (
                          <button
                            type="button"
                            className="button secondary"
                            aria-label={`Đổi vai trò ${entry.username}`}
                            onClick={() => {
                              setFeedback('');
                              setRoleEditor(entry);
                            }}
                          >
                            Đổi vai trò
                          </button>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
      {issuing && (
        <Modal
          title="Cấp tài khoản nhân viên"
          onClose={() => {
            if (!sendingIssue) setIssuing(false);
          }}
        >
          <EmployeeAccountForm
            submit={issue}
            label="Cấp tài khoản"
            assignRole
          />
        </Modal>
      )}
      {roleEditor && (
        <StaffRoleEditor
          account={roleEditor}
          csrf={session.csrfToken}
          close={() => setRoleEditor(null)}
          onSaved={(account) => {
            setRoleEditor(null);
            setFeedback(
              `Đã đổi vai trò của ${account.username} thành ${STAFF_ROLE_LABELS[account.role]}.`,
            );
            return refresh();
          }}
        />
      )}
      {review && (
        <Modal
          title={
            review.decision === 'approve'
              ? 'Duyệt tài khoản'
              : 'Từ chối yêu cầu'
          }
          onClose={() => {
            if (!reviewing) setReview(null);
          }}
        >
          <div className="ops-stack">
            <p>
              {review.decision === 'approve'
                ? `${review.name} sẽ có thể đăng nhập với vai trò Nhân viên.`
                : `Từ chối yêu cầu đăng ký của ${review.name}? Tài khoản này sẽ không thể đăng nhập.`}
            </p>
            {reviewError && <Notice tone="danger">{reviewError}</Notice>}
            <div className="ops-dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setReview(null)}
                disabled={reviewing}
              >
                Hủy
              </button>
              <button
                className="button"
                type="button"
                onClick={() => void decide()}
                disabled={reviewing}
              >
                {reviewing
                  ? 'Đang xử lý…'
                  : review.decision === 'approve'
                    ? 'Duyệt tài khoản'
                    : 'Từ chối yêu cầu'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
