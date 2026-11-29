import type { components } from '@ba-anh-em/api-contract';
import type { StaffSession } from '../api/menu-api';
import { staffReturnPath } from '../api/staff-auth.ts';

type AccountList = components['schemas']['StaffAccountsDto'];
type AccountInput = components['schemas']['StaffAccountInputDto'];
type IssueAccountInput = components['schemas']['IssueStaffAccountInputDto'];
type StaffRole = StaffSession['displayRole'];
type LoginInput = components['schemas']['StaffPasswordLoginDto'] & {
  role: StaffRole;
};

const sessionKey = 'bae-ui-preview-role';
const accounts: AccountList = {
  pending: [
    {
      id: 'preview-pending',
      displayName: 'Nhân viên chờ duyệt',
      username: 'nhanvien.mau',
      requestedAt: '2026-11-21T08:00:00.000Z',
    },
  ],
  employees: [
    {
      id: 'preview-employee',
      displayName: 'Nhân viên mẫu',
      username: 'demo',
      role: 'employee',
      status: 'active',
      active: true,
    },
  ],
};

function fail(status: number, code: string, message: string) {
  return Response.json({ code, message }, { status });
}

function noContent() {
  return new Response(null, { status: 204 });
}

function readBody<T>(init?: RequestInit): T {
  return JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as T;
}

/** Local UI fixture. Form submissions stay in this tab. */
export const staffPreviewFetch: typeof fetch = async (input, init) => {
  init?.signal?.throwIfAborted();
  const target = input instanceof Request ? input.url : input.toString();
  const path = new URL(target, window.location.origin).pathname;
  const method = init?.method ?? 'GET';
  const storedRole = window.sessionStorage.getItem(sessionKey);
  const role =
    storedRole === 'admin' || storedRole === 'employee' ? storedRole : null;

  if (path === '/api/v1/ops/sessions' && method === 'POST') {
    const {
      username,
      password,
      role: requestedRole,
      returnTo,
    } = readBody<LoginInput>(init);
    if (
      username !== 'demo' ||
      !password.trim() ||
      (requestedRole !== 'admin' && requestedRole !== 'employee')
    ) {
      return fail(
        401,
        'DEMO_LOGIN',
        'Dùng tài khoản demo và điền ô mật khẩu để xem thử.',
      );
    }
    window.sessionStorage.setItem(sessionKey, requestedRole);
    return Response.json({ location: staffReturnPath(returnTo) });
  }

  if (path === '/api/v1/ops/staff-account-requests' && method === 'POST') {
    const { displayName, username } = readBody<AccountInput>(init);
    accounts.pending.push({
      id: crypto.randomUUID(),
      displayName,
      username,
      requestedAt: new Date().toISOString(),
    });
    return noContent();
  }

  if (path === '/api/v1/ops/sessions/current') {
    if (method === 'DELETE') {
      window.sessionStorage.removeItem(sessionKey);
      return noContent();
    }
    if (!role)
      return fail(401, 'DEMO_SESSION', 'Hãy đăng nhập bằng tài khoản mẫu.');
    return Response.json({
      displayName: role === 'admin' ? 'Quản trị viên mẫu' : 'Nhân viên mẫu',
      displayRole: role as StaffRole,
      user: { id: `preview-${role}` },
      permissions: [],
      csrfToken: 'ui-preview',
      expiresAt: '2099-01-01T00:00:00.000Z',
    } satisfies StaffSession);
  }

  const accountsPath = '/api/v1/ops/staff-accounts';
  if (path === accountsPath || path.startsWith(accountsPath + '/')) {
    if (role !== 'admin')
      return fail(
        403,
        'DEMO_ACCESS',
        'Chọn vai trò quản trị viên để xem màn hình này.',
      );

    if (path === accountsPath && method === 'GET')
      return Response.json(accounts);
    if (path === accountsPath && method === 'POST') {
      const {
        displayName,
        username,
        role: accountRole = 'employee',
      } = readBody<IssueAccountInput>(init);
      const entry: AccountList['employees'][number] = {
        id: crypto.randomUUID(),
        displayName,
        username,
        role: accountRole,
        status: 'active',
        active: true,
      };
      accounts.employees.push(entry);
      return Response.json(entry, { status: 201 });
    }

    const match = /^\/api\/v1\/ops\/staff-accounts\/([^/]+)$/.exec(path);
    if (match && method === 'PATCH') {
      const { status, role: nextRole } = readBody<
        Partial<components['schemas']['AccountDecisionDto']> & {
          role?: components['schemas']['StaffRole'];
        }
      >(init);
      if (nextRole) {
        const account = accounts.employees.find(({ id }) => id === match[1]);
        if (!account)
          return fail(404, 'DEMO_ACCOUNT', 'Không tìm thấy tài khoản.');
        account.role = nextRole;
        return Response.json(account);
      }
      const index = accounts.pending.findIndex(({ id }) => id === match[1]);
      const entry = accounts.pending[index];
      if (!entry) return fail(409, 'DEMO_REVIEW', 'Yêu cầu đã được xử lý.');
      accounts.pending.splice(index, 1);
      if (status === 'active') {
        const { id, displayName, username } = entry;
        accounts.employees.push({
          id,
          displayName,
          username,
          role: 'employee',
          status: 'active',
          active: true,
        });
      }
      return noContent();
    }
  }

  return fail(404, 'DEMO_ONLY', 'Tác vụ này không có dữ liệu mẫu.');
};
