import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { bookingApi, guestBookingKey } from '../../api/booking-api';
import { ApiServiceError } from '../../api/contracts';
import {
  depositsApi,
  guestDepositKey,
  type GuestDeposit,
} from '../../api/deposits-api';
import { money } from '../../shared/model';
import { Empty, Notice, Panel, Status } from '../../shared/ui';
import {
  BookingFrame,
  BookingReadFeedback,
  BookingReferenceRequired,
  GuestSummary,
  normalizeBookingReference,
} from './booking-ui';

const privateRead = {
  gcTime: 0,
  retry: false,
  refetchOnWindowFocus: true,
} as const;
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'medium',
});

export function LiveDeposit() {
  const [params] = useSearchParams();
  const rawReference = params.get('id');
  const id = normalizeBookingReference(rawReference);
  return id ? (
    <DepositWorkspace key={id} reservation={id} />
  ) : (
    <BookingReferenceRequired
      title="Đặt cọc VietQR"
      invalid={Boolean(rawReference)}
    />
  );
}

function DepositWorkspace({ reservation }: { reservation: string }) {
  const client = useQueryClient();
  const [issued, setIssued] = useState('');
  const [issueError, setIssueError] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const attempt = useRef<string | undefined>(undefined);
  const bookingKey = guestBookingKey(reservation);
  const booking = useQuery({
    ...privateRead,
    queryKey: bookingKey,
    queryFn: ({ signal }) => bookingApi.get(reservation, signal),
  });
  const id = booking.data?.deposit?.id ?? issued;
  const deposit = useQuery({
    ...privateRead,
    queryKey: guestDepositKey(reservation, id),
    enabled: !!id && !booking.isError,
    queryFn: ({ signal }) => depositsApi.guest(reservation, id, signal),
    refetchInterval: ({ state }) =>
      state.data?.status === 'pending' || state.data?.status === 'review'
        ? 10_000
        : false,
  });

  async function issue() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setIssueError('');
    attempt.current ??= crypto.randomUUID();
    try {
      const session = await bookingApi.session();
      const created = await depositsApi.create(
        reservation,
        attempt.current,
        session.csrfToken,
      );
      client.setQueryData(guestDepositKey(reservation, created.id), created);
      setIssued(created.id);
      attempt.current = undefined;
      void client.invalidateQueries({ queryKey: bookingKey });
    } catch (failure) {
      const rejected =
        failure instanceof ApiServiceError &&
        ((failure.status >= 400 && failure.status < 500) ||
          failure.code === 'PAYMENT_UNCONFIGURED');
      if (rejected) {
        attempt.current = undefined;
        setIssueError(failure.message);
        if (failure.status < 500) void booking.refetch();
      } else
        setIssueError(
          'Chưa nhận được mã cọc. Thử lại để đọc kết quả cùng yêu cầu.',
        );
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <BookingFrame
      title="Đặt cọc VietQR"
      description={`Lượt ${reservation}`}
      action={
        <Link
          className="button secondary"
          to={`/dat-ban/ket-qua?id=${encodeURIComponent(reservation)}`}
        >
          Về kết quả đặt bàn
        </Link>
      }
    >
      <div className="transaction deposit-transaction">
        <Panel className="transaction-main stack">
          {booking.isPending ? (
            <BookingReadFeedback pending title="Đang tải lượt đặt…" />
          ) : booking.isError ? (
            <BookingReadFeedback
              title="Chưa tải được lượt đặt"
              error={booking.error}
              retry={() => void booking.refetch()}
            />
          ) : id ? (
            deposit.isPending ? (
              <BookingReadFeedback pending title="Đang tải khoản cọc…" />
            ) : deposit.isError ? (
              <BookingReadFeedback
                title="Chưa tải được trạng thái cọc"
                error={deposit.error}
                retry={() => void deposit.refetch()}
              />
            ) : (
              <PaymentDetails
                key={deposit.data.id}
                payment={deposit.data}
                refresh={() => {
                  void deposit.refetch();
                  void booking.refetch();
                }}
              />
            )
          ) : booking.data.nextActions.includes('request_deposit') ? (
            <>
              <h2>Thông tin chuyển khoản</h2>
              <p>
                VietQR sẽ điền thông tin người nhận, số tiền cọc và nội dung cho
                lượt này.
              </p>
              {issueError && <Notice tone="danger">{issueError}</Notice>}
              <button
                className="button"
                type="button"
                onClick={() => void issue()}
                disabled={busy}
              >
                {busy ? 'Đang tạo…' : 'Tạo mã VietQR'}
              </button>
            </>
          ) : (
            <Empty title="Lượt đặt chưa có khoản cọc khả dụng" />
          )}
        </Panel>
        {booking.data && !booking.isError && (
          <GuestSummary draft={booking.data} />
        )}
      </div>
    </BookingFrame>
  );
}

function PaymentDetails({
  payment,
  refresh,
}: {
  payment: GuestDeposit;
  refresh: () => void;
}) {
  const [expiredAt, setExpiredAt] = useState<string | null>(null);
  const [image, setImage] = useState({ failed: false, attempt: 0 });
  const [copyFeedback, setCopyFeedback] = useState('');
  useEffect(() => {
    if (!payment.qrImage) return;
    const timer = window.setTimeout(
      () => setExpiredAt(payment.expiresAt),
      Math.max(0, Date.parse(payment.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [payment.expiresAt, payment.qrImage]);
  const expired =
    payment.status === 'expired' ||
    (payment.status === 'pending' &&
      (expiredAt === payment.expiresAt ||
        Date.parse(payment.expiresAt) <= Date.now()));
  async function copy() {
    try {
      await navigator.clipboard.writeText(payment.reference);
      setCopyFeedback('Đã sao chép nội dung chuyển khoản.');
    } catch {
      setCopyFeedback('Hãy sao chép nội dung hiển thị.');
    }
  }
  const payTo = !expired ? payment.payTo : null;
  return (
    <>
      <div className="row deposit-heading">
        <h2>Thông tin chuyển khoản</h2>
        <Status kind="deposit" value={expired ? 'expired' : payment.status} />
      </div>
      <div
        className="deposit-grid"
        data-payable={Boolean(payTo && payment.qrImage && !image.failed)}
      >
        <dl className="fact-list deposit-payee">
          <div>
            <dt>Số tiền cọc</dt>
            <dd>{money(payment.amountDue)}</dd>
          </div>
          <div>
            <dt>Hạn chuyển</dt>
            <dd>{dateFormat.format(new Date(payment.expiresAt))}</dd>
          </div>
          {payTo && (
            <>
              <div>
                <dt>Ngân hàng</dt>
                <dd>
                  {payTo.bankCode === '970422' ? 'MB Bank' : payTo.bankCode}
                </dd>
              </div>
              <div>
                <dt>Số tài khoản</dt>
                <dd>{payTo.accountNumber}</dd>
              </div>
              <div>
                <dt>Chủ tài khoản</dt>
                <dd>{payTo.accountName}</dd>
              </div>
            </>
          )}
        </dl>
        {payTo && payment.qrImage && !image.failed && (
          <div className="qr-box vietqr-box">
            <img
              key={image.attempt}
              src={payment.qrImage}
              width="260"
              height="308"
              alt="Mã VietQR đặt cọc"
              referrerPolicy="no-referrer"
              onError={() => setImage({ ...image, failed: true })}
            />
          </div>
        )}
        <dl className="fact-list deposit-reference">
          <div>
            <dt>Nội dung chuyển khoản</dt>
            <dd>{payment.reference}</dd>
          </div>
        </dl>
      </div>
      {payTo && payment.qrImage && image.failed && (
        <Notice tone="warning">
          <p>
            Chưa tải được ảnh VietQR. Thông tin chuyển khoản vẫn hiển thị ở
            trên.
          </p>
          <button
            className="button secondary"
            type="button"
            onClick={() =>
              setImage({ failed: false, attempt: image.attempt + 1 })
            }
          >
            Tải lại mã QR
          </button>
        </Notice>
      )}
      {payTo && payment.qrImage && (
        <Notice>
          Lượt đặt được xác nhận sau khi khoản cọc được đối chiếu.
        </Notice>
      )}
      {expired && (
        <Notice tone="warning">Đã hết hạn chuyển cọc cho lượt này.</Notice>
      )}
      {payment.status === 'exception' && (
        <Notice tone="warning">Khoản cọc đang cần nhân sự xử lý.</Notice>
      )}
      <div className="row">
        {payTo && (
          <button className="button" type="button" onClick={() => void copy()}>
            Sao chép nội dung
          </button>
        )}
        <button className="button secondary" type="button" onClick={refresh}>
          Kiểm tra trạng thái cọc
        </button>
      </div>
      {copyFeedback && <p role="status">{copyFeedback}</p>}
    </>
  );
}
