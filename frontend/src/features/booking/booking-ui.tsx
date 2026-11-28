import type { ReactNode } from 'react';
import { CalendarDays, Clock3, Users } from 'lucide-react';
import { Link } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import { displayDate, type BookingDraft } from '../../shared/model';
import { Empty, Loading, PageHead, Panel } from '../../shared/ui';

export function BookingFrame({
  title,
  description,
  action,
  compact,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`container public-page${compact ? ' result-page' : ''}`}>
      <PageHead title={title} description={description} action={action} />
      {children}
    </div>
  );
}

export function normalizeBookingReference(value: string | null) {
  const normalized = value?.trim().toUpperCase() ?? '';
  return /^[A-Z0-9][A-Z0-9-]{0,63}$/.test(normalized) ? normalized : null;
}

export function BookingReferenceRequired({
  title,
  invalid = false,
}: {
  title: string;
  invalid?: boolean;
}) {
  return (
    <BookingFrame title={title} compact>
      <Panel>
        <Empty
          title={invalid ? 'Mã đặt bàn không hợp lệ' : 'Chưa có lượt đặt bàn'}
          description={
            invalid
              ? 'Kiểm tra mã trên xác nhận đặt bàn và nhập lại.'
              : 'Mở đường dẫn kết quả của lượt đã đặt hoặc bắt đầu một lượt mới.'
          }
          action={
            <Link
              className="button"
              to={invalid ? '/tra-cuu-dat-cho' : '/dat-ban'}
            >
              {invalid ? 'Tra cứu lại' : 'Đặt bàn mới'}
            </Link>
          }
        />
      </Panel>
    </BookingFrame>
  );
}

export function BookingReadFeedback({
  pending,
  title,
  error,
  retry,
}: {
  pending?: boolean;
  title: string;
  error?: unknown;
  retry?: () => void;
}) {
  const inaccessible =
    error instanceof ApiServiceError && [401, 403, 404].includes(error.status);
  return pending ? (
    <Loading label={title} />
  ) : (
    <Empty
      title={inaccessible ? 'Không tìm thấy lượt trong phiên này' : title}
      description={
        inaccessible
          ? 'Kiểm tra mã và dùng phiên đã đặt bàn. Nếu phiên đã hết hạn hoặc bạn đổi thiết bị, hãy liên hệ nhà hàng để được hỗ trợ.'
          : undefined
      }
      action={
        inaccessible ? (
          <div className="row">
            <Link className="button" to="/tra-cuu-dat-cho">
              Tra cứu lại
            </Link>
            <Link className="button secondary" to="/dat-ban">
              Đặt bàn mới
            </Link>
          </div>
        ) : (
          retry && (
            <button className="button secondary" type="button" onClick={retry}>
              Thử lại
            </button>
          )
        )
      }
    />
  );
}

export function GuestSummary({
  draft,
  children,
}: {
  draft: Pick<BookingDraft, 'date' | 'time' | 'guests'>;
  children?: ReactNode;
}) {
  return (
    <Panel className="guest-summary stack">
      <h2>Tóm tắt đặt bàn</h2>
      <dl className="fact-list">
        <div>
          <dt>
            <CalendarDays size={17} aria-hidden="true" /> Ngày đến
          </dt>
          <dd>{draft.date ? displayDate(draft.date) : 'Chưa chọn'}</dd>
        </div>
        <div>
          <dt>
            <Clock3 size={17} aria-hidden="true" /> Khung giờ
          </dt>
          <dd>{draft.time || 'Chưa chọn'}</dd>
        </div>
        <div>
          <dt>
            <Users size={17} aria-hidden="true" /> Số khách
          </dt>
          <dd>{draft.guests} khách</dd>
        </div>
      </dl>
      {children}
    </Panel>
  );
}
