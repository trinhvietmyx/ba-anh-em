import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiServiceError } from '../../api/contracts';
import { menuStaffKey } from '../../api/menu-api';
import { opsBookingKey } from '../../api/operations-api';
import type { OpsSummary } from '../../api/operations-api';
import { Empty, Notice, Panel } from '../../shared/ui';

export const liveQuerySettings = {
  retry: false,
  gcTime: 0,
  refetchOnWindowFocus: true,
} as const;
export const liveTimes = Array.from(
  { length: 20 },
  (_, index) => `${11 + Math.floor(index / 2)}:${index % 2 ? '30' : '00'}`,
);
export const tableReference = (booking: OpsSummary) =>
  booking.tables.map(({ code }) => code).join(', ') || 'Chưa phân bàn';

export function permissionError(error: unknown) {
  return error instanceof ApiServiceError && [401, 403].includes(error.status);
}

export function transientReadError(error: unknown) {
  return (
    !permissionError(error) &&
    (!(error instanceof ApiServiceError) ||
      error.retryable ||
      (error.status < 300 && error.code === 'INVALID_RESPONSE'))
  );
}

export function OperationsRefreshError({ retry }: { retry: () => void }) {
  return (
    <Notice tone="warning">
      <p>
        Chưa cập nhật được dữ liệu. Màn hình đang hiển thị kết quả lần đọc
        trước.
      </p>
      <button type="button" className="button secondary" onClick={retry}>
        Thử tải lại
      </button>
    </Notice>
  );
}

export function OperationsReadError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const status = error instanceof ApiServiceError ? error.status : undefined;
  const problem =
    status === 403
      ? 'Không có quyền truy cập'
      : status === 401
        ? 'Phiên nhân sự đã hết hạn'
        : status === 404
          ? 'Không tìm thấy lượt đặt'
          : 'Chưa tải được dữ liệu vận hành';
  return (
    <Panel>
      <Empty
        title={problem}
        action={
          status === 403 || status === 404 ? undefined : (
            <button type="button" className="button secondary" onClick={retry}>
              Thử lại
            </button>
          )
        }
      />
    </Panel>
  );
}

export function useOpsWrite<T, R>(
  request: (input: T, key: string) => Promise<R>,
) {
  const client = useQueryClient();
  const attempt = useRef<{ input: T; key: string } | null>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState('');

  async function run(input: T): Promise<R | undefined> {
    if (inFlight.current) return;
    const current = attempt.current ?? { input, key: crypto.randomUUID() };
    attempt.current = current;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await request(current.input, current.key);
      attempt.current = null;
      setUncertain(false);
      await client.invalidateQueries({ queryKey: opsBookingKey });
      return result;
    } catch (failure) {
      if (
        failure instanceof ApiServiceError &&
        failure.status >= 400 &&
        failure.status < 500 &&
        (failure.status !== 429 || !uncertain)
      ) {
        attempt.current = null;
        setUncertain(false);
        setError(failure.message);
        if (permissionError(failure))
          void client.invalidateQueries({ queryKey: menuStaffKey });
        if ([401, 403, 409, 422].includes(failure.status))
          await client.invalidateQueries({ queryKey: opsBookingKey });
      } else {
        setUncertain(true);
        setError(
          'Chưa nhận được kết quả. Gửi lại cùng yêu cầu để kiểm tra lần lưu.',
        );
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { run, busy, uncertain, error, resetError: () => setError('') };
}
