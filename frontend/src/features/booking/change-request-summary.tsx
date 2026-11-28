import type { ChangeRequest } from '../../api/reservation-changes-api';
import { displayDate } from '../../shared/model';
import { Badge } from '../../shared/ui';

const statusDetails = {
  pending: ['Chờ xử lý', 'warning'],
  approved: ['Đã duyệt', 'success'],
  rejected: ['Đã từ chối', 'danger'],
} as const;
const requestTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short',
});

export function ChangeRequestSummary({ request }: { request: ChangeRequest }) {
  const [label, tone] = statusDetails[request.status];
  return (
    <>
      <div className="row">
        <h3>{request.kind === 'reschedule' ? 'Đổi lịch' : 'Hủy lượt đặt'}</h3>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <dl className="fact-list">
        {request.proposedDate && (
          <div>
            <dt>Lịch đề xuất</dt>
            <dd>
              {displayDate(request.proposedDate)} · {request.proposedTime} ·{' '}
              {request.proposedGuestCount} khách
            </dd>
          </div>
        )}
        <div>
          <dt>Gửi lúc</dt>
          <dd>{requestTime.format(new Date(request.createdAt))}</dd>
        </div>
        <div>
          <dt>Lý do gửi</dt>
          <dd>{request.reason}</dd>
        </div>
        {request.decidedAt && (
          <div>
            <dt>Xử lý lúc</dt>
            <dd>{requestTime.format(new Date(request.decidedAt))}</dd>
          </div>
        )}
        {request.decisionReason && (
          <div>
            <dt>Phản hồi nhà hàng</dt>
            <dd>{request.decisionReason}</dd>
          </div>
        )}
      </dl>
    </>
  );
}
