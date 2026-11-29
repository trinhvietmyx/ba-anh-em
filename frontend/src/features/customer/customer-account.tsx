import { useState, type FormEvent } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import { customerApi, type CustomerSession } from '../../api/customer-api';
import { displayDate } from '../../shared/model';
import {
  Empty,
  Loading,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import './customer-account.css';

function message(error: unknown) {
  return error instanceof ApiServiceError
    ? error.message
    : 'Chưa thể xử lý yêu cầu. Vui lòng thử lại.';
}

export function CustomerAccount() {
  const session = useQuery({
    queryKey: ['customer', 'current'],
    queryFn: ({ signal }) => customerApi.current(signal),
    retry: false,
    gcTime: 0,
  });

  return (
    <div className="container public-page customer-account">
      <PageHead
        title="Tài khoản khách"
        description="Xem lại và quản lý các lượt đặt bàn của bạn."
      />
      {session.isPending ? (
        <Loading label="Đang kiểm tra phiên đăng nhập…" />
      ) : session.isError ? (
        <Panel className="stack">
          <Notice tone="danger">{message(session.error)}</Notice>
          <button
            className="button secondary"
            onClick={() => void session.refetch()}
          >
            Thử lại
          </button>
        </Panel>
      ) : session.data ? (
        <AccountProfile key={session.data.user.id} session={session.data} />
      ) : (
        <AccountAccess />
      )}
    </div>
  );
}

function AccountAccess() {
  const [register, setRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const next = {
      username: String(data.get('username') ?? '').trim(),
      password: String(data.get('password') ?? ''),
    };
    setBusy(true);
    setNotice(undefined);
    try {
      if (register) {
        if (next.password !== data.get('confirmation')) {
          setNotice({ text: 'Hai mật khẩu chưa khớp.', error: true });
          return;
        }
        await customerApi.register({
          ...next,
          displayName: String(data.get('displayName') ?? '').trim(),
        });
        form.reset();
        setUsername(next.username);
        setRegister(false);
        setNotice({ text: 'Đã tạo tài khoản. Bạn có thể đăng nhập.' });
      } else {
        await customerApi.login(next);
        window.location.reload();
      }
    } catch (error) {
      setNotice({ text: message(error), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="customer-access stack">
      <h2>{register ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
      <form
        className="stack"
        key={String(register)}
        onSubmit={(event) => void submit(event)}
      >
        {register && (
          <label className="field">
            <span>Tên của bạn</span>
            <input
              className="input"
              name="displayName"
              autoComplete="name"
              required
              maxLength={80}
            />
          </label>
        )}
        <label className="field">
          <span>Tên đăng nhập</span>
          <input
            className="input"
            name="username"
            autoComplete="username"
            defaultValue={username}
            required
            maxLength={64}
            minLength={register ? 3 : 1}
          />
        </label>
        <label className="field">
          <span>Mật khẩu</span>
          <input
            className="input"
            name="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            maxLength={200}
            minLength={register ? 8 : 1}
          />
        </label>
        {register && (
          <label className="field">
            <span>Nhập lại mật khẩu</span>
            <input
              className="input"
              name="confirmation"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={200}
            />
          </label>
        )}
        {notice && (
          <Notice tone={notice.error ? 'danger' : 'success'}>
            {notice.text}
          </Notice>
        )}
        <div className="row">
          <button className="button" type="submit" disabled={busy}>
            {busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}
          </button>
          <button
            type="button"
            className="button tertiary"
            disabled={busy}
            onClick={() => {
              setNotice(undefined);
              setRegister(!register);
            }}
          >
            {register ? 'Về đăng nhập' : 'Đăng ký'}
          </button>
        </div>
      </form>
    </Panel>
  );
}

function AccountProfile({ session }: { session: CustomerSession }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    setBusy(true);
    setError('');
    try {
      await customerApi.logout(session.csrfToken);
      window.location.reload();
    } catch (error) {
      setError(message(error));
      setBusy(false);
    }
  }

  return (
    <div className="customer-account-grid">
      <ReservationHistory userId={session.user.id} />
      <aside className="customer-profile stack">
        <Panel className="stack">
          <h2>{session.user.displayName}</h2>
          <p className="customer-muted">{session.user.username}</p>
          {error && <Notice tone="danger">{error}</Notice>}
          <button
            className="button secondary"
            type="button"
            disabled={busy}
            onClick={() => void logout()}
          >
            {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
          </button>
        </Panel>
        <PasswordForm csrf={session.csrfToken} />
      </aside>
    </div>
  );
}

function ReservationHistory({ userId }: { userId: string }) {
  const history = useInfiniteQuery({
    queryKey: ['customer', 'reservations', userId],
    queryFn: ({ pageParam, signal }) => customerApi.history(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    retry: false,
    gcTime: 0,
  });
  const items = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Panel className="customer-history stack">
      <h2>Lịch sử đặt bàn</h2>
      {history.isPending ? (
        <Loading label="Đang tải lịch sử…" />
      ) : history.isError && !history.data ? (
        <>
          <Notice tone="danger">{message(history.error)}</Notice>
          <button
            className="button secondary"
            onClick={() => void history.refetch()}
          >
            Thử lại
          </button>
        </>
      ) : items.length ? (
        <>
          <ul className="customer-reservations">
            {items.map((item) => (
              <li key={item.id}>
                <div className="stack">
                  <h3>{item.id}</h3>
                  <p className="customer-muted">
                    {displayDate(item.date)} · {item.time} · {item.guests} khách
                  </p>
                  <Status value={item.status} kind="booking" />
                </div>
                <Link
                  className="button secondary"
                  to={'/dat-ban/ket-qua?id=' + encodeURIComponent(item.id)}
                >
                  Xem lượt
                </Link>
              </li>
            ))}
          </ul>
          {history.isFetchNextPageError && (
            <Notice tone="danger">{message(history.error)}</Notice>
          )}
          {history.hasNextPage && (
            <button
              className="button secondary"
              disabled={history.isFetchingNextPage}
              onClick={() => void history.fetchNextPage()}
            >
              {history.isFetchingNextPage ? 'Đang tải…' : 'Xem thêm'}
            </button>
          )}
        </>
      ) : (
        <Empty
          title="Chưa có lượt đặt bàn"
          description="Đặt bàn khi đã đăng nhập để xem lại trên thiết bị khác."
          action={
            <Link className="button" to="/dat-ban">
              Đặt bàn
            </Link>
          }
        />
      )}
    </Panel>
  );
}

function PasswordForm({ csrf }: { csrf: string }) {
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setNotice(undefined);
    try {
      await customerApi.changePassword(
        String(data.get('currentPassword')),
        String(data.get('newPassword')),
        csrf,
      );
      form.reset();
      setNotice({ text: 'Đã đổi mật khẩu.' });
    } catch (error) {
      setNotice({ text: message(error), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="stack">
      <h2>Đổi mật khẩu</h2>
      <form className="stack" onSubmit={(event) => void submit(event)}>
        <label className="field">
          <span>Mật khẩu hiện tại</span>
          <input
            className="input"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
          />
        </label>
        <label className="field">
          <span>Mật khẩu mới</span>
          <input
            className="input"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={200}
          />
        </label>
        {notice && (
          <Notice tone={notice.error ? 'danger' : 'success'}>
            {notice.text}
          </Notice>
        )}
        <button className="button" type="submit" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu mật khẩu'}
        </button>
      </form>
    </Panel>
  );
}
