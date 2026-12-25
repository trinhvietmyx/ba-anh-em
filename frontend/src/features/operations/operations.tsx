import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  ClipboardList,
  Clock3,
  CookingPot,
  CreditCard,
  Flame,
  Grid2X2,
  List,
  Menu,
  Search,
  ShieldCheck,
  Sofa,
  Star,
  UsersRound,
  Utensils,
  X,
} from 'lucide-react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from 'react-router';
import {
  operationsPageAccess,
  OPS_PATHS,
  ROLE_LABELS,
  type Role,
} from '../../shared/access';
import { useRestaurant } from '../../app/restaurant-context';
import { ApiServiceError } from '../../api/contracts';
import { bookingUsesApi } from '../../api/booking-api';
import { usesDemoTransport } from '../../api/data-source';
import {
  menuApi,
  menuStaffKey,
  menuUsesApi,
  type StaffSession,
} from '../../api/menu-api';
import {
  operationsApi,
  opsBookingKey,
  type KitchenStatus,
  type KitchenTicket,
  type OpsKitchenResponse,
  type OpsReportResponse,
  type ReportGranularity,
} from '../../api/operations-api';
import { staffAccountsApi } from '../../api/staff-accounts-api';
import { staffReturnPath, staffRole } from '../../api/staff-auth';
import { clearStaffCache } from '../../api/staff-cache';
import {
  DEMO_DATE,
  DEPOSIT_AMOUNT,
  TABLES,
  TIMES,
  displayDate,
  isTableOccupied,
  money,
  todayAtVenue,
  type Booking,
} from '../../shared/model';
import {
  Badge,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import {
  liveQuerySettings,
  liveTimes,
  OperationsReadError,
} from './live-ops-shared';
import {
  bookingLabels,
  DateField,
  SummaryFields,
  TimeField,
  validDate,
} from './operations-fields';
import { EmployeeAccountForm } from './staff-account-form';
import './operations.css';

const {
  signIn: SIGN_IN,
  bookings: BOOKINGS,
  floor: FLOOR,
  kitchen: KITCHEN,
  deposits: DEPOSITS,
  reports: REPORTS,
} = OPS_PATHS;

const roles = {
  employee: {
    label: 'Nhân viên',
    description: 'Quản lý đặt chỗ, phân bàn, món đặt trước và tiền cọc',
    icon: UsersRound,
  },
  admin: {
    label: 'Quản trị viên',
    description: 'Quản lý thực đơn, bàn và báo cáo',
    icon: ShieldCheck,
  },
};

type OperationsRole = Exclude<Role, 'customer'>;
const roleOptions: OperationsRole[] = ['employee', 'admin'];
const nav = [
  { to: BOOKINGS, label: 'Đặt chỗ', icon: ClipboardList },
  { to: FLOOR, label: 'Sơ đồ bàn', icon: Grid2X2 },
  { to: KITCHEN, label: 'Chuẩn bị bếp', icon: CookingPot },
  { to: DEPOSITS, label: 'Đối chiếu cọc', icon: CreditCard },
  { to: REPORTS, label: 'Báo cáo', icon: ChartNoAxesColumn },
  { to: OPS_PATHS.accounts, label: 'Tài khoản', icon: UsersRound },
];

const expandedNav = [
  {
    to: OPS_PATHS.menu,
    label: 'Quản lý thực đơn',
    icon: Utensils,
  },
  {
    to: OPS_PATHS.events,
    label: 'Yêu cầu đặt tiệc',
    icon: CalendarDays,
  },
  {
    to: OPS_PATHS.reviews,
    label: 'Quản lý đánh giá',
    icon: Star,
  },
];
const operationsSources = { booking: bookingUsesApi, menu: menuUsesApi };
const liveLandingPages = [
  BOOKINGS,
  FLOOR,
  DEPOSITS,
  OPS_PATHS.menu,
  KITCHEN,
  REPORTS,
  OPS_PATHS.accounts,
];

function OpsBrand() {
  return (
    <Link className="ops-brand" to="/">
      <span className="ops-brand-icon">
        <Flame size={22} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span>
        <strong>Ba Anh Em</strong>
        <small>Vận hành nhà hàng</small>
      </span>
    </Link>
  );
}

export function OpsSignIn() {
  const { scenario } = useRestaurant();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<OperationsRole>('employee');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const state = location.state as {
    returnTo?: string;
    expired?: boolean;
  } | null;
  const returnTo = typeof state?.returnTo === 'string' ? state.returnTo : '';
  const expired = state?.expired || scenario === 'ops-expired';

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username') ?? '').trim();
    const password = String(form.get('password') ?? '');
    if (!/^[a-z0-9][a-z0-9._@+-]{2,63}$/i.test(username)) {
      setError('Nhập tên tài khoản hợp lệ.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await menuApi.login({
        username,
        password,
        role,
        returnTo: staffReturnPath(returnTo),
      });
      clearStaffCache(queryClient);
      navigate(staffReturnPath(result.location), { replace: true });
    } catch (failure) {
      setError(
        failure instanceof ApiServiceError && failure.status < 500
          ? failure.message
          : 'Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="ops-sign-in">
      <div className="ops-sign-in-inner">
        <OpsBrand />
        <Panel className="ops-sign-in-panel">
          <PageHead
            title="Đăng nhập vận hành"
            description="Dùng tài khoản được cấp để đăng nhập."
          />
          {expired && (
            <Notice tone="warning">
              Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
            </Notice>
          )}
          <form
            className="ops-stack"
            method="post"
            onSubmit={signIn}
            aria-busy={busy}
          >
            {usesDemoTransport && (
              <fieldset className="ops-role-options" disabled={busy}>
                <legend>Vai trò</legend>
                {roleOptions.map((option) => (
                  <label className="ops-role-option" key={option}>
                    <input
                      type="radio"
                      name="role"
                      value={option}
                      checked={role === option}
                      onChange={() => setRole(option)}
                      aria-describedby={`ops-role-${option}-description`}
                    />
                    <span>
                      <strong>{roles[option].label}</strong>
                      <small id={`ops-role-${option}-description`}>
                        {roles[option].description}
                      </small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            <label className="ops-field">
              <span>Tài khoản</span>
              <input
                className="input"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={64}
                disabled={busy}
                required
              />
            </label>
            <label className="ops-field">
              <span>Mật khẩu</span>
              <input
                className="input"
                type="password"
                name="password"
                autoComplete="current-password"
                maxLength={256}
                disabled={busy}
                required
              />
            </label>
            {error && <Notice tone="danger">{error}</Notice>}
            <button className="button ops-wide" type="submit" disabled={busy}>
              {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </button>
            <p className="ops-account-help">
              Chưa có tài khoản?{' '}
              <Link to={OPS_PATHS.register} className="ops-inline-link">
                Đăng ký tài khoản nhân viên
              </Link>
            </p>
          </form>
        </Panel>
        <Link className="text-link ops-sign-in-return" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Về trang chủ
        </Link>
      </div>
    </main>
  );
}

export function OpsRegister() {
  const [sent, setSent] = useState(false);

  return (
    <main className="ops-sign-in">
      <div className="ops-sign-in-inner">
        <OpsBrand />
        <Panel className="ops-sign-in-panel">
          <PageHead
            title="Đăng ký tài khoản nhân viên"
            description="Gửi thông tin để quản trị viên duyệt tài khoản."
          />
          {sent ? (
            <>
              <Notice tone="success">
                Đã tiếp nhận thông tin. Nếu đây là yêu cầu mới, bạn có thể đăng
                nhập sau khi quản trị viên duyệt.
              </Notice>
              <Link className="button ops-wide" to={OPS_PATHS.signIn}>
                Về trang đăng nhập
              </Link>
            </>
          ) : (
            <EmployeeAccountForm
              label="Gửi đăng ký"
              submit={async (input) => {
                await staffAccountsApi.register(input);
                setSent(true);
              }}
            />
          )}
        </Panel>
        {!sent && (
          <Link className="text-link ops-sign-in-return" to={OPS_PATHS.signIn}>
            <ArrowLeft size={16} aria-hidden="true" /> Về trang đăng nhập
          </Link>
        )}
      </div>
    </main>
  );
}

export function OpsLayout() {
  const { role: activeRole, setRole, scenario, setScenario } = useRestaurant();
  const { pathname, search, hash, key } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const staff = useQuery({
    queryKey: menuStaffKey,
    queryFn: ({ signal }) => menuApi.session(signal),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
  });
  const menuOpen = menuAt === key;
  const returnTo = pathname + search + hash;
  const authenticatedRole = staff.data
    ? staffRole(staff.data.displayRole)
    : null;

  useEffect(() => {
    if (authenticatedRole && activeRole !== authenticatedRole)
      setRole(authenticatedRole);
  }, [activeRole, authenticatedRole, setRole]);

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
  }, [activeRole, authenticatedRole, pathname, staff.isSuccess]);

  if (staff.isPending) {
    return (
      <OpsSessionFeedback title="Đang kiểm tra đăng nhập">
        <p role="status">Vui lòng chờ trong giây lát.</p>
      </OpsSessionFeedback>
    );
  }

  if (staff.error instanceof ApiServiceError && staff.error.status === 401) {
    return (
      <Navigate
        to={SIGN_IN}
        replace
        state={{ returnTo, expired: activeRole !== 'customer' }}
      />
    );
  }

  if (staff.isError) {
    return (
      <OpsSessionFeedback
        title="Chưa tải được khu vực vận hành"
        description="Kiểm tra kết nối rồi thử lại."
      >
        <Notice tone="danger">
          {staff.error instanceof ApiServiceError
            ? staff.error.message
            : 'Chưa kết nối được với máy chủ.'}
        </Notice>
        <button
          className="button secondary ops-wide"
          type="button"
          onClick={() => void staff.refetch()}
        >
          Thử lại
        </button>
      </OpsSessionFeedback>
    );
  }

  if (!staff.data || !authenticatedRole || activeRole !== authenticatedRole) {
    return (
      <OpsSessionFeedback title="Đang tải quyền truy cập">
        <p role="status">Vui lòng chờ trong giây lát.</p>
      </OpsSessionFeedback>
    );
  }

  const session = staff.data;
  const role: OperationsRole = authenticatedRole;

  const access = operationsPageAccess(pathname, session, operationsSources);
  const links = nav.filter(
    ({ to }) =>
      operationsPageAccess(to, session, operationsSources) === 'allowed',
  );
  const more = expandedNav.filter(
    ({ to }) =>
      operationsPageAccess(to, session, operationsSources) === 'allowed',
  );
  const landing =
    bookingUsesApi || menuUsesApi
      ? liveLandingPages.find(
          (to) =>
            operationsPageAccess(to, session, operationsSources) === 'allowed',
        )
      : (links[0]?.to ?? more[0]?.to);
  const atHome = pathname.replace(/\/+$/, '') === OPS_PATHS.home;
  if (atHome && landing) return <Navigate to={landing} replace />;
  const RoleIcon = roles[role].icon;

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await menuApi.logout(session.csrfToken);
    } catch (error) {
      if (!(error instanceof ApiServiceError && error.status === 401)) {
        setLogoutError('Chưa đăng xuất được. Vui lòng thử lại.');
        setLoggingOut(false);
        return;
      }
    }
    clearStaffCache(queryClient);
    setRole('customer');
    navigate(SIGN_IN, { replace: true, state: { returnTo } });
  }

  return (
    <div className="ops-shell">
      <a className="skip-link" href="#ops-main">
        Đến nội dung chính
      </a>
      <aside
        className="ops-sidebar"
        data-open={menuOpen}
        aria-label="Khu vực vận hành"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !menuOpen) return;
          setMenuAt(null);
          menuButton.current?.focus();
        }}
      >
        <div className="ops-sidebar-head">
          <OpsBrand />
          <button
            ref={menuButton}
            type="button"
            className="ops-menu-button"
            aria-label={
              menuOpen ? 'Đóng điều hướng vận hành' : 'Mở điều hướng vận hành'
            }
            aria-expanded={menuOpen}
            aria-controls="ops-sidebar-nav"
            onClick={() => setMenuAt(menuOpen ? null : key)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <div className="ops-sidebar-body" id="ops-sidebar-nav">
          <nav className="ops-nav" aria-label="Điều hướng vận hành">
            {links.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} onClick={() => setMenuAt(null)}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
            {more.length > 0 && (
              <div className="ops-nav-extra">
                {more.map(({ to, icon: Icon, label }) => (
                  <NavLink key={to} to={to} onClick={() => setMenuAt(null)}>
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
              </div>
            )}
          </nav>
          <div className="ops-sidebar-session">
            <span className="ops-session-icon">
              <RoleIcon size={18} aria-hidden="true" />
            </span>
            <span className="ops-session-user">
              <strong>{session.displayName}</strong>
              <small>
                {session.role === 'kitchen'
                  ? 'Bếp'
                  : session.role === 'manager'
                    ? 'Quản lý'
                    : roles[role].label}
              </small>
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              disabled={loggingOut}
            >
              {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
            </button>
            {logoutError && (
              <small className="ops-logout-error" role="alert">
                {logoutError}
              </small>
            )}
          </div>
        </div>
      </aside>
      <main ref={main} className="ops-main" id="ops-main" tabIndex={-1}>
        <div className="ops-content">
          {atHome || access !== 'allowed' ? (
            <OpsUnavailable access={access} atHome={atHome} />
          ) : !bookingUsesApi &&
            !menuUsesApi &&
            scenario === 'ops-error' &&
            (nav.some(({ to }) => to === pathname) ||
              /^\/van-hanh\/dat-cho\/[^/]+\/?$/.test(pathname)) ? (
            <OpsReadRecovery
              key={pathname}
              title={
                nav.find(({ to }) => to === pathname)?.label ??
                'Chi tiết lượt đặt'
              }
              onRetry={() => {
                setScenario('normal');
                main.current?.focus({ preventScroll: true });
              }}
            />
          ) : (
            <Outlet context={session} />
          )}
        </div>
      </main>
    </div>
  );
}

function OpsSessionFeedback({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main className="ops-sign-in">
      <div className="ops-sign-in-inner">
        <OpsBrand />
        <Panel className="ops-sign-in-panel">
          <PageHead title={title} description={description} />
          {children}
        </Panel>
      </div>
    </main>
  );
}

function OpsUnavailable({
  access,
  atHome,
}: {
  access: ReturnType<typeof operationsPageAccess>;
  atHome: boolean;
}) {
  const title = atHome
    ? 'Chưa có màn hình được cấp quyền'
    : access === 'unavailable'
      ? 'Chưa kết nối dữ liệu vận hành'
      : 'Không có quyền truy cập';
  return (
    <Panel className="ops-detail-panel">
      <PageHead
        title={title}
        description={
          atHome
            ? 'Liên hệ quản trị viên để được cấp quyền cho công việc của bạn.'
            : access === 'unavailable'
              ? 'Chức năng này chưa có trong khu vực vận hành qua API.'
              : 'Tài khoản hiện tại chưa được cấp quyền mở trang này.'
        }
      />
      <Link
        className="button secondary ops-retry"
        to={atHome ? '/' : OPS_PATHS.home}
      >
        {atHome ? 'Về trang chủ' : 'Về khu vực vận hành'}{' '}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </Panel>
  );
}

function OpsReadRecovery({
  title,
  onRetry,
}: {
  title: string;
  onRetry: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const status = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => {
      if (retrying) onRetry();
      else setLoading(false);
    }, 480);
    return () => window.clearTimeout(timer);
  }, [loading, retrying, onRetry]);

  useEffect(() => {
    if (!loading) status.current?.focus({ preventScroll: true });
  }, [loading]);

  return (
    <div className="ops-stack">
      <PageHead title={title} />
      {loading ? (
        <section className="ops-table-panel ops-skeleton">
          <p role="status">Đang tải dữ liệu vận hành…</p>
          {Array.from({ length: 4 }, (_, index) => (
            <div className="ops-skeleton-row" key={index} aria-hidden="true" />
          ))}
        </section>
      ) : (
        <Panel className="ops-detail-panel">
          <div ref={status} tabIndex={-1}>
            <Notice tone="danger">
              Chưa tải được dữ liệu. Thử lại để tiếp tục với bộ lọc hiện tại.
            </Notice>
          </div>
          <button
            className="button secondary ops-retry"
            type="button"
            onClick={() => {
              setRetrying(true);
              setLoading(true);
            }}
          >
            Thử lại
          </button>
        </Panel>
      )}
    </div>
  );
}

function sectionDay(date: string) {
  return date ? displayDate(date) : 'Chưa chọn ngày';
}

function reference(booking: Booking) {
  return booking.tables.length ? booking.tables.join(', ') : 'Chưa phân bàn';
}

function sourceName(source: Booking['source']) {
  return source === 'chat' ? 'Trợ lý AI' : 'Website';
}

function useOpsBookings() {
  const { bookings, scenario } = useRestaurant();
  return scenario === 'empty' ? [] : bookings;
}

function audit(text: string, role: Role) {
  const stamp = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date());
  return `${text} · ${ROLE_LABELS[role]} · ${stamp}`;
}

function isActive(booking: Booking) {
  return (
    booking.status === 'pending' ||
    booking.status === 'confirmed' ||
    booking.status === 'arrived'
  );
}

function isLateDeposit(booking: Booking) {
  return (
    booking.deposit === 'expired' ||
    booking.history.some((entry) =>
      /(?:tiền|cọc).*?(?:đến trễ|đến sau hạn|\(sau hạn\)|quá hạn giữ bàn)/i.test(
        entry,
      ),
    )
  );
}

export function OpsList() {
  const bookings = useOpsBookings();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const dateParam = params.get('date') ?? DEMO_DATE;
  const date = validDate(dateParam) ? dateParam : '';
  const rawTime = params.get('time') ?? '';
  const time = TIMES.includes(rawTime) ? rawTime : '';
  const query = params.get('q') ?? '';
  const rawStatus = params.get('status') ?? '';
  const status = Object.hasOwn(bookingLabels, rawStatus) ? rawStatus : '';
  const list = bookings
    .filter(
      (booking) =>
        (query.trim()
          ? booking.id.toLowerCase().includes(query.trim().toLowerCase())
          : booking.date === date) &&
        (!time || booking.time === time) &&
        (!status || booking.status === status),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.time.localeCompare(b.time) ||
        a.id.localeCompare(b.id),
    );
  const filtered = Boolean(query || time || status || date !== DEMO_DATE);

  function setFilter(filter: string, value: string) {
    const next = new URLSearchParams(params);
    if (value || filter === 'date') next.set(filter, value);
    else next.delete(filter);
    setParams(next, { replace: true });
  }

  function reset() {
    setParams({}, { replace: true });
  }

  return (
    <div className="ops-stack">
      <PageHead
        title="Đặt chỗ"
        description="Tìm theo mã hoặc lọc theo ngày, giờ và trạng thái."
        action={
          <Link
            className="button secondary"
            to={`${FLOOR}?date=${encodeURIComponent(date)}${time ? `&time=${time}` : ''}`}
          >
            <Grid2X2 size={17} aria-hidden="true" /> Sơ đồ bàn
          </Link>
        }
      />
      <div
        className="ops-filters ops-filters-bookings"
        role="group"
        aria-label="Bộ lọc đặt chỗ"
      >
        <DateField
          value={date}
          onChange={(value) => setFilter('date', value)}
        />
        <TimeField
          all
          value={time}
          onChange={(value) => setFilter('time', value)}
        />
        <label className="field ops-field">
          <span>Trạng thái</span>
          <select
            className="input"
            value={status}
            onChange={(event) => setFilter('status', event.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(bookingLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field ops-field">
          <span>Tìm theo mã</span>
          <span className="ops-search">
            <Search size={17} aria-hidden="true" />
            <input
              className="input"
              type="search"
              placeholder="Nhập mã lượt đặt"
              value={query}
              onChange={(event) => setFilter('q', event.target.value)}
            />
          </span>
        </label>
        <button
          className="button tertiary ops-filter-reset"
          type="button"
          onClick={reset}
          disabled={!filtered}
        >
          Đặt lại
        </button>
      </div>
      <section className="ops-table-panel" aria-labelledby="ops-bookings-title">
        <div className="ops-results-head">
          <h2 id="ops-bookings-title">
            {query.trim() ? 'Kết quả tìm theo mã' : sectionDay(date)}
          </h2>
          <span role="status">{list.length} lượt đặt</span>
        </div>
        {list.length === 0 ? (
          <Empty
            title="Không tìm thấy lượt đặt"
            description="Đổi bộ lọc hoặc kiểm tra lại mã đặt chỗ."
            action={
              filtered && (
                <button
                  className="button secondary"
                  type="button"
                  onClick={reset}
                >
                  Đặt lại bộ lọc
                </button>
              )
            }
          />
        ) : (
          <table className="ops-table ops-responsive-table">
            <thead>
              <tr>
                <th scope="col">Mã lượt</th>
                <th scope="col">Dùng bữa</th>
                <th scope="col">Số khách</th>
                <th scope="col">Đặt chỗ</th>
                <th scope="col">Kênh</th>
                <th scope="col">Bố trí</th>
              </tr>
            </thead>
            <tbody>
              {list.map((booking) => (
                <tr key={booking.id}>
                  <th scope="row">
                    <Link
                      className="ops-table-link"
                      to={`${BOOKINGS}/${encodeURIComponent(booking.id)}`}
                      state={{ listSearch: location.search }}
                    >
                      {booking.id}
                      <ChevronRight size={15} aria-hidden="true" />
                    </Link>
                  </th>
                  <td data-label="Dùng bữa">
                    <span className="ops-time">{booking.time}</span>
                    {query.trim() && <small>{sectionDay(booking.date)}</small>}
                  </td>
                  <td data-label="Số khách">{booking.guests} khách</td>
                  <td data-label="Đặt chỗ">
                    <Status value={booking.status} kind="booking" />
                  </td>
                  <td data-label="Kênh">{sourceName(booking.source)}</td>
                  <td data-label="Bố trí">{reference(booking)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

type ServiceStatus = 'confirmed' | 'arrived' | 'completed' | 'no-show';

const serviceActions: Record<
  ServiceStatus,
  { title: string; description: string }
> = {
  confirmed: {
    title: 'Xác nhận lượt đặt',
    description: 'Xác nhận lượt đặt với bàn đã phân và cọc đã xác minh.',
  },
  arrived: {
    title: 'Ghi nhận khách đến',
    description: 'Đánh dấu khách đã đến.',
  },
  completed: {
    title: 'Ghi nhận đã phục vụ',
    description: 'Đánh dấu đã phục vụ và kết thúc lượt đặt.',
  },
  'no-show': {
    title: 'Ghi nhận khách không đến',
    description:
      'Ghi nhận khách không đến, mở lại bàn và tiếp tục đối chiếu tiền cọc.',
  },
};

function allowedServiceActions(booking: Booking) {
  const actions: ServiceStatus[] = [];
  if (
    booking.status === 'pending' &&
    booking.tables.length &&
    booking.deposit === 'verified'
  )
    actions.push('confirmed');
  if (booking.status === 'confirmed') actions.push('arrived', 'no-show');
  if (booking.status === 'arrived') actions.push('completed');
  return actions;
}

export function OpsDetail() {
  const { id } = useParams();
  const bookings = useOpsBookings();
  const { dishes, role, updateBooking } = useRestaurant();
  const location = useLocation();
  const navigationState = location.state as { listSearch?: string } | null;
  const listSearch = navigationState?.listSearch?.startsWith('?')
    ? navigationState.listSearch
    : '';
  const backLink = (
    <Link className="button tertiary ops-back" to={BOOKINGS + listSearch}>
      <ArrowLeft size={16} aria-hidden="true" /> Danh sách đặt chỗ
    </Link>
  );
  const [decision, setDecision] = useState<{
    id: string;
    status: ServiceStatus;
    version: number;
  } | null>(null);
  const [confirmedCondition, setConfirmedCondition] = useState(false);
  const [feedback, setFeedback] = useState<{
    id: string;
    text: string;
    warning?: boolean;
  } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const booking = bookings.find((item) => item.id === id);

  useEffect(() => {
    if (feedback?.id === id) resultRef.current?.focus();
  }, [feedback, id]);

  if (!booking)
    return (
      <div className="ops-stack">
        {backLink}
        <Panel>
          <Empty
            title="Không tìm thấy lượt đặt"
            description="Kiểm tra mã hoặc mở lượt đặt từ danh sách."
          />
        </Panel>
      </div>
    );

  const statusActions = allowedServiceActions(booking);
  const currentDecision = decision?.id === id ? decision : null;
  const currentFeedback = feedback?.id === id ? feedback : null;

  function begin(status: ServiceStatus) {
    if (!booking) return;
    setDecision({ id: booking.id, status, version: booking.history.length });
    setConfirmedCondition(false);
  }

  function save() {
    if (!booking || !currentDecision) return;
    const { status, version } = currentDecision;
    setDecision(null);
    if (
      version !== booking.history.length ||
      !allowedServiceActions(booking).includes(status)
    ) {
      setFeedback({
        id: booking.id,
        text: 'Lượt đặt vừa thay đổi. Kiểm tra lại trước khi lưu.',
        warning: true,
      });
      return;
    }
    if (status === 'no-show' && !confirmedCondition) return;
    updateBooking(
      booking.id,
      { status },
      audit(serviceActions[status].title, role),
    );
    setFeedback({
      id: booking.id,
      text: `Đã lưu kết quả: ${bookingLabels[status].toLowerCase()}.`,
    });
  }

  return (
    <div className="ops-stack">
      {backLink}
      <PageHead
        title={booking.id}
        description={`${sectionDay(booking.date)} · ${booking.time} · ${booking.guests} khách`}
        action={<Status value={booking.status} kind="booking" />}
      />
      {currentFeedback && (
        <div tabIndex={-1} ref={resultRef}>
          <Notice tone={currentFeedback.warning ? 'warning' : 'success'}>
            {currentFeedback.text}
          </Notice>
        </div>
      )}
      <div className="ops-detail-grid">
        <div className="ops-detail-aside ops-stack">
          <Panel className="ops-detail-panel ops-action-panel">
            <h2>Kết quả phục vụ</h2>
            {statusActions.length ? (
              statusActions.map((status, index) => (
                <button
                  className={`button ops-wide${index ? ' secondary' : ''}`}
                  key={status}
                  type="button"
                  onClick={() => begin(status)}
                >
                  {serviceActions[status].title}
                </button>
              ))
            ) : (
              <p className="ops-muted">
                {booking.status === 'pending'
                  ? 'Phân bàn và xác minh cọc trước khi xác nhận.'
                  : 'Đã ghi nhận kết quả phục vụ.'}
              </p>
            )}
            {role === 'admin' && (
              <Link
                className="ops-inline-link"
                to={`${BOOKINGS}/${encodeURIComponent(booking.id)}/doi-huy`}
              >
                Xử lý yêu cầu đổi/hủy{' '}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <div className="ops-panel-heading">
              <h2>Bố trí bàn</h2>
              <Sofa size={19} aria-hidden="true" />
            </div>
            <p className="ops-data-strong">{reference(booking)}</p>
            {isActive(booking) ? (
              <Link
                className="ops-inline-link"
                to={`${FLOOR}?${new URLSearchParams({ id: booking.id, date: booking.date, time: booking.time })}`}
              >
                Mở sơ đồ phân bàn <ChevronRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <p className="ops-muted">Lượt đã kết thúc.</p>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <div className="ops-panel-heading">
              <h2>Tiền cọc</h2>
              <CreditCard size={19} aria-hidden="true" />
            </div>
            <p className="ops-data-strong">{money(DEPOSIT_AMOUNT)}</p>
            <Status value={booking.deposit} kind="deposit" />
            <Link
              className="ops-inline-link"
              to={`${DEPOSITS}?id=${encodeURIComponent(booking.id)}`}
            >
              Mở đối chiếu cọc <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </Panel>
        </div>
        <div className="ops-detail-main ops-stack">
          <Panel className="ops-detail-panel">
            <h2>Thông tin lượt đặt</h2>
            <SummaryFields
              fields={[
                ['Khách đặt', booking.name],
                ['Liên hệ', booking.phone],
                ['Ngày dùng bữa', sectionDay(booking.date)],
                ['Khung giờ', booking.time],
                ['Số khách', `${booking.guests} khách`],
                ['Kênh đặt', sourceName(booking.source)],
              ]}
            />
            {booking.note && (
              <p className="ops-booking-note">
                <strong>Ghi chú</strong>
                <span>{booking.note}</span>
              </p>
            )}
          </Panel>
          <Panel className="ops-detail-panel">
            <div className="ops-panel-heading">
              <h2>Món đặt trước</h2>
              <Link
                className="ops-inline-link"
                to={`${KITCHEN}?date=${booking.date}&time=${booking.time}`}
              >
                Mở chuẩn bị bếp <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {booking.kitchenChanged && (
              <Notice tone="warning">
                Món đặt trước đã thay đổi sau khi chốt.
              </Notice>
            )}
            {booking.items.length ? (
              <ul className="ops-line-list">
                {booking.items.map(({ dishId, quantity }) => (
                  <li key={dishId}>
                    <span>
                      {dishes.find((dish) => dish.id === dishId)?.name ??
                        dishId}
                    </span>
                    <strong>× {quantity}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ops-muted">Chưa có món đặt trước.</p>
            )}
          </Panel>
          {role === 'admin' && (
            <Panel className="ops-detail-panel">
              <h2>Lịch sử cập nhật</h2>
              {booking.history.length ? (
                <ol className="ops-history">
                  {booking.history.map((entry, index) => (
                    <li key={`${index}-${entry}`}>{entry}</li>
                  ))}
                </ol>
              ) : (
                <p className="ops-muted">Chưa có cập nhật.</p>
              )}
            </Panel>
          )}
        </div>
      </div>
      {currentDecision && (
        <Modal
          title={serviceActions[currentDecision.status].title}
          onClose={() => setDecision(null)}
        >
          <div className="ops-stack">
            <p>
              {booking.id} · {booking.time} · {booking.guests} khách
            </p>
            <p>{serviceActions[currentDecision.status].description}</p>
            {currentDecision.status === 'no-show' && (
              <label className="ops-check">
                <input
                  type="checkbox"
                  checked={confirmedCondition}
                  onChange={(event) =>
                    setConfirmedCondition(event.target.checked)
                  }
                />
                <span>Đã hết giờ giữ bàn và khách vẫn chưa đến.</span>
              </label>
            )}
            <div className="ops-dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => setDecision(null)}
              >
                Quay lại
              </button>
              <button
                className="button"
                type="button"
                disabled={
                  currentDecision.status === 'no-show' && !confirmedCondition
                }
                onClick={save}
              >
                Xác nhận kết quả
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function OpsFloor() {
  const bookings = useOpsBookings();
  const [params, setParams] = useSearchParams();
  const requested = bookings.find((booking) => booking.id === params.get('id'));
  const defaultTime =
    TIMES.find((time) => time === '18:00') ?? TIMES[0] ?? '18:00';
  const dateParam = params.get('date') ?? requested?.date ?? DEMO_DATE;
  const date = validDate(dateParam) ? dateParam : '';
  const timeParam = params.get('time') ?? requested?.time ?? '';
  const time = TIMES.includes(timeParam) ? timeParam : defaultTime;
  const areas = [...new Set(TABLES.map(({ area }) => area))];
  const [area, setArea] = useState('');
  const [view, setView] = useState<'map' | 'list' | null>(null);
  const [wide, setWide] = useState(
    () => window.matchMedia('(min-width: 1280px)').matches,
  );
  const shownView = view ?? (wide ? 'map' : 'list');
  const candidates = bookings.filter(
    (booking) =>
      booking.date === date && booking.time === time && isActive(booking),
  );
  const selected = params.has('id')
    ? candidates.find((booking) => booking.id === params.get('id'))
    : candidates[0];

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1280px)');
    const update = () => setWide(desktop.matches);
    desktop.addEventListener('change', update);
    return () => desktop.removeEventListener('change', update);
  }, []);

  function shift(nextDate: string, nextTime: string) {
    setParams({ date: nextDate, time: nextTime }, { replace: true });
  }

  function selectBooking(id: string) {
    setParams({ date, time, id }, { replace: true });
  }

  return (
    <div className="ops-stack">
      <PageHead
        title="Sơ đồ bàn"
        description="Chọn ngày và giờ để xem bàn trống hoặc phân bàn."
      />
      <div className="ops-filters" role="group" aria-label="Bộ lọc sơ đồ bàn">
        <DateField value={date} onChange={(value) => shift(value, time)} />
        <TimeField value={time} onChange={(value) => shift(date, value)} />
        <label className="field ops-field">
          <span>Khu vực</span>
          <select
            className="input"
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">Tất cả khu vực</option>
            {areas.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        {candidates.length > 0 && (
          <label className="field ops-field">
            <span>Lượt đặt</span>
            <select
              className="input"
              value={selected?.id ?? ''}
              onChange={(event) => selectBooking(event.target.value)}
            >
              <option value="">Chọn lượt đặt</option>
              {candidates.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.id} · {item.guests} khách
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {requested && !isActive(requested) && (
        <Notice tone="warning">
          Lượt {requested.id} đã kết thúc. Chọn lượt còn hiệu lực để phân bàn.
        </Notice>
      )}
      {!date ? (
        <Panel>
          <Empty
            title="Chọn ngày để xem bàn"
            description="Chọn thêm khung giờ nếu cần."
          />
        </Panel>
      ) : (
        <FloorWorkspace
          key={`${date}-${time}-${selected?.id ?? ''}`}
          booking={selected}
          date={date}
          time={time}
          area={area}
          view={shownView}
          setView={setView}
          hasCandidates={candidates.length > 0}
        />
      )}
    </div>
  );
}

function FloorWorkspace({
  booking,
  date,
  time,
  area,
  view,
  setView,
  hasCandidates,
}: {
  booking?: Booking;
  date: string;
  time: string;
  area: string;
  view: 'map' | 'list';
  setView: (value: 'map' | 'list') => void;
  hasCandidates: boolean;
}) {
  const bookings = useOpsBookings();
  const { updateBooking, role } = useRestaurant();
  const [draft, setDraft] = useState<string[] | null>(null);
  const [version, setVersion] = useState<number | null>(null);
  const [inspected, setInspected] = useState('');
  const [feedback, setFeedback] = useState<{
    text: string;
    warning?: boolean;
  } | null>(null);
  const proposal = draft ?? booking?.tables ?? [];
  const changed =
    proposal.length !== (booking?.tables.length ?? 0) ||
    proposal.some((id) => !booking?.tables.includes(id));
  const capacity = TABLES.filter((table) => proposal.includes(table.id)).reduce(
    (total, { seats }) => total + seats,
    0,
  );
  const areas = [
    ...new Set(
      TABLES.filter((table) => !area || table.area === area).map(
        (table) => table.area,
      ),
    ),
  ];
  const inspectedTable = TABLES.find((table) => table.id === inspected);

  function occupying(id: string) {
    return bookings.find((item) =>
      isTableOccupied([item], id, date, time, booking?.id),
    );
  }

  function selectTable(id: string) {
    if (!booking) {
      setInspected(id);
      return;
    }
    if (!draft) setVersion(booking.history.length);
    setDraft(
      proposal.includes(id)
        ? proposal.filter((item) => item !== id)
        : [...proposal, id],
    );
    setFeedback(null);
  }

  function resetDraft() {
    setDraft(null);
    setVersion(null);
    setFeedback(null);
  }

  function save() {
    if (!booking || !changed) return;
    const conflict = proposal.filter((id) =>
      isTableOccupied(bookings, id, date, time, booking.id),
    );
    if (!isActive(booking) || version !== booking.history.length) {
      setDraft(null);
      setVersion(null);
      setFeedback({
        text: 'Lượt đặt vừa thay đổi. Kiểm tra bàn đã phân rồi chọn lại.',
        warning: true,
      });
    } else if (conflict.length) {
      setFeedback({
        text: `Bàn ${conflict.join(', ')} đã có lượt khác trong khung này. Chọn bàn khác.`,
        warning: true,
      });
    } else if (capacity < booking.guests) {
      setFeedback({
        text: `Phương án có ${capacity} chỗ cho ${booking.guests} khách. Chọn thêm bàn.`,
        warning: true,
      });
    } else {
      const tables = TABLES.filter((table) => proposal.includes(table.id)).map(
        (table) => table.id,
      );
      updateBooking(
        booking.id,
        { tables },
        audit(`Phân bàn ${tables.join(', ')}`, role),
      );
      setDraft(null);
      setVersion(null);
      setFeedback({ text: `Đã lưu ${tables.join(', ')} cho ${booking.id}.` });
    }
  }

  return (
    <div className="ops-floor-grid">
      <Panel className="ops-floor-board">
        <div className="ops-panel-heading ops-floor-title">
          <div>
            <h2>Bàn trong khung {time}</h2>
            <p className="ops-muted">{sectionDay(date)}</p>
          </div>
          <div
            className="ops-view-switch"
            role="group"
            aria-label="Cách xem bàn"
          >
            <button
              type="button"
              aria-pressed={view === 'map'}
              onClick={() => setView('map')}
            >
              <Grid2X2 size={17} aria-hidden="true" /> Sơ đồ
            </button>
            <button
              type="button"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <List size={17} aria-hidden="true" /> Danh sách
            </button>
          </div>
        </div>
        <ul className="ops-floor-legend" aria-label="Trạng thái bàn">
          <li data-tone="free">Còn trống</li>
          <li data-tone="held">Đã giữ</li>
          <li data-tone="busy">Đã đặt</li>
          <li data-tone="current">Bàn đã phân</li>
        </ul>
        {booking && (
          <div className="ops-floor-jump">
            <span role="status">
              {proposal.length} bàn · {capacity} chỗ / {booking.guests} khách
            </span>
            <a className="ops-inline-link" href="#ops-floor-editor">
              Xem phương án <ChevronRight size={15} aria-hidden="true" />
            </a>
          </div>
        )}
        {!areas.length && (
          <Empty
            title="Chưa có dữ liệu bàn"
            description="Thử chọn khu vực khác."
          />
        )}
        {areas.map((zone) => (
          <section className="ops-floor-zone" key={zone}>
            <h3>{zone}</h3>
            <div className={`ops-floor-tables ops-floor-${view}`}>
              {TABLES.filter((table) => table.area === zone).map((table) => {
                const assigned = booking?.tables.includes(table.id);
                const occupied = occupying(table.id);
                const tone = occupied
                  ? occupied.status === 'pending'
                    ? 'held'
                    : 'busy'
                  : assigned
                    ? 'current'
                    : 'free';
                const label = {
                  free: 'Còn trống',
                  held: 'Đã giữ',
                  busy: 'Đã đặt',
                  current: 'Bàn đã phân',
                }[tone];
                const pressed = booking
                  ? proposal.includes(table.id)
                  : inspected === table.id;
                return (
                  <button
                    type="button"
                    className="ops-floor-table"
                    key={table.id}
                    data-tone={tone}
                    aria-pressed={pressed}
                    onClick={() => selectTable(table.id)}
                  >
                    <span className="ops-floor-table-code">
                      <Sofa size={18} aria-hidden="true" />
                      <strong>{table.id}</strong>
                    </span>
                    <span>{table.seats} chỗ</span>
                    <span className="ops-floor-table-state">
                      {label}
                      {occupied && <small>{occupied.id}</small>}
                    </span>
                    {pressed && (
                      <Check
                        className="ops-table-tick"
                        size={16}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </Panel>
      <Panel className="ops-detail-panel ops-floor-editor">
        <h2 id="ops-floor-editor" tabIndex={-1}>
          Phân bàn
        </h2>
        {!hasCandidates && (
          <p className="ops-muted">Khung này chưa có lượt cần phân bàn.</p>
        )}
        {booking ? (
          <>
            <SummaryFields
              fields={[
                [
                  'Mã lượt',
                  <Link
                    className="ops-inline-link"
                    to={`${BOOKINGS}/${encodeURIComponent(booking.id)}`}
                  >
                    {booking.id} <ChevronRight size={14} aria-hidden="true" />
                  </Link>,
                ],
                ['Đặt chỗ', <Status value={booking.status} kind="booking" />],
                ['Bàn đã phân', reference(booking)],
                [
                  'Bàn đang chọn',
                  proposal.length ? proposal.join(', ') : 'Chưa chọn bàn',
                ],
                ['Sức chứa', `${capacity} chỗ / ${booking.guests} khách`],
              ]}
            />
            {feedback && (
              <Notice tone={feedback.warning ? 'warning' : 'success'}>
                {feedback.text}
              </Notice>
            )}
            <div className="ops-dialog-actions">
              {changed && (
                <button
                  type="button"
                  className="button tertiary"
                  onClick={resetDraft}
                >
                  Bỏ thay đổi
                </button>
              )}
              <button
                type="button"
                className="button"
                disabled={!changed}
                onClick={save}
              >
                Lưu phương án
              </button>
            </div>
          </>
        ) : inspectedTable ? (
          <SummaryFields
            fields={[
              ['Bàn đang xem', inspectedTable.id],
              ['Sức chứa', `${inspectedTable.seats} chỗ`],
              [
                'Lượt đang dùng bàn',
                occupying(inspectedTable.id)?.id ?? 'Còn trống',
              ],
            ]}
          />
        ) : (
          <p className="ops-muted">Chọn bàn để xem số chỗ và lượt đặt.</p>
        )}
      </Panel>
    </div>
  );
}

const kitchenStatusLabels: Record<KitchenStatus, string> = {
  pending: 'Chờ chuẩn bị',
  preparing: 'Đang chuẩn bị',
  ready: 'Đã chuẩn bị xong',
  cancelled: 'Đã hủy',
};

export function OpsKitchen() {
  const bookings = useOpsBookings();
  const { dishes } = useRestaurant();
  const staff = useOutletContext<StaffSession>();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const dateParam =
    params.get('date') ?? (bookingUsesApi ? todayAtVenue() : DEMO_DATE);
  const date = validDate(dateParam) ? dateParam : '';
  const timeParam = params.get('time') ?? '';
  const time = (
    bookingUsesApi
      ? /^([01]\d|2[0-3]):[0-5]\d$/.test(timeParam)
      : TIMES.includes(timeParam)
  )
    ? timeParam
    : '';
  const changesOnly = params.get('changes') === 'yes';
  const filters = { date, time: time || undefined, changesOnly };
  const query = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'kitchen', filters],
    queryFn: ({ signal }) => operationsApi.kitchen(filters, signal),
    enabled: bookingUsesApi && Boolean(date),
    refetchInterval: 30_000,
  });
  const updateKitchen = useMutation({
    mutationFn: ({
      id,
      status,
      version,
    }: {
      id: string;
      status: 'preparing' | 'ready';
      version: number;
    }) => operationsApi.updateKitchen(id, status, version, staff.csrfToken),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: opsBookingKey }),
    onError: () => query.refetch(),
  });
  function advancePreparation(ticket: KitchenTicket) {
    if (ticket.version === undefined) return;
    updateKitchen.mutate({
      id: ticket.reservationId,
      version: ticket.version,
      status: ticket.kitchenStatus === 'pending' ? 'preparing' : 'ready',
    });
  }
  const listed: OpsKitchenResponse['tickets'] = bookingUsesApi
    ? (query.data?.tickets ?? [])
    : bookings
        .filter(
          (booking) =>
            booking.date === date &&
            (!time || booking.time === time) &&
            booking.items.length > 0 &&
            (!changesOnly || booking.kitchenChanged) &&
            (booking.status === 'confirmed' || booking.status === 'arrived'),
        )
        .map((booking) => ({
          reservationId: booking.id,
          time: booking.time,
          changedAfterCutoff: Boolean(booking.kitchenChanged),
          items: booking.items.map(({ dishId, quantity }) => ({
            dishId,
            quantity,
            name: dishes.find((dish) => dish.id === dishId)?.name ?? dishId,
          })),
          deltas: [],
        }));
  const shifts = new Map<string, OpsKitchenResponse['tickets']>();
  for (const ticket of listed) {
    const shift = shifts.get(ticket.time);
    if (shift) shift.push(ticket);
    else shifts.set(ticket.time, [ticket]);
  }
  const hours = [...shifts.keys()].sort();
  const timeOptions = bookingUsesApi
    ? [...new Set([...liveTimes, ...hours, ...(time ? [time] : [])])].sort()
    : TIMES;

  function setFilter(nextDate: string, nextTime: string, changed: boolean) {
    const next: Record<string, string> = { date: nextDate };
    if (nextTime) next.time = nextTime;
    if (changed) next.changes = 'yes';
    setParams(next, { replace: true });
  }

  return (
    <div className="ops-stack">
      <PageHead
        title="Chuẩn bị bếp"
        description="Xem số lượng món đặt trước theo giờ phục vụ."
      />
      <div
        className="ops-filters"
        role="group"
        aria-label="Bộ lọc chuẩn bị bếp"
      >
        <DateField
          value={date}
          onChange={(value) => setFilter(value, time, changesOnly)}
        />
        <TimeField
          all
          value={time}
          options={timeOptions}
          allowCustom={bookingUsesApi}
          onChange={(value) => setFilter(date, value, changesOnly)}
        />
        <label className="ops-check ops-filter-check">
          <input
            type="checkbox"
            checked={changesOnly}
            onChange={(event) => setFilter(date, time, event.target.checked)}
          />{' '}
          <span>Chỉ xem món đổi sau khi chốt</span>
        </label>
      </div>
      {!date ? (
        <Panel>
          <Empty title="Chọn ngày để xem món cần chuẩn bị" />
        </Panel>
      ) : bookingUsesApi && query.isPending ? (
        <Loading label="Đang tải phiếu bếp…" />
      ) : bookingUsesApi && query.isError ? (
        <OperationsReadError
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <section
          className="ops-kitchen-section"
          aria-labelledby="ops-kitchen-title"
        >
          <div className="ops-results-head ops-kitchen-head">
            <h2 id="ops-kitchen-title">Cần chuẩn bị</h2>
            <span role="status">{listed.length} phiếu</span>
          </div>
          {!hours.length && (
            <Panel>
              <Empty
                title={
                  changesOnly
                    ? 'Chưa có thay đổi sau chốt'
                    : 'Chưa có món cần chuẩn bị'
                }
                description="Thử chọn ngày hoặc giờ khác."
              />
            </Panel>
          )}
          {hours.map((hour) => (
            <section className="ops-kitchen-shift" key={hour}>
              <h3>
                <Clock3 size={18} aria-hidden="true" /> {hour}
              </h3>
              <div className="ops-kitchen-tickets">
                {shifts.get(hour)?.map((ticket) => (
                  <Panel
                    className="ops-kitchen-ticket"
                    key={ticket.reservationId}
                  >
                    <div className="ops-panel-heading">
                      <h4>{ticket.code ?? ticket.reservationId}</h4>
                      {ticket.kitchenStatus && (
                        <Badge>
                          {kitchenStatusLabels[ticket.kitchenStatus]}
                        </Badge>
                      )}
                      {ticket.changedAfterCutoff &&
                        (bookingUsesApi || ticket.items.length > 1) && (
                          <Badge tone="warning">Thay đổi sau chốt</Badge>
                        )}
                    </div>
                    {ticket.note && <p className="ops-muted">{ticket.note}</p>}
                    {ticket.items.length ? (
                      <ul className="ops-line-list" aria-label="Món hiện tại">
                        {ticket.items.map(({ dishId, name, quantity }) => (
                          <li key={dishId}>
                            <span className="ops-kitchen-item">
                              {name}
                              {!bookingUsesApi &&
                                ticket.changedAfterCutoff &&
                                ticket.items.length === 1 && (
                                  <Badge tone="warning">
                                    Thay đổi sau chốt
                                  </Badge>
                                )}
                            </span>
                            <strong>× {quantity}</strong>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="ops-muted">
                        Đã bỏ toàn bộ món của lượt này.
                      </p>
                    )}
                    {ticket.deltas.length > 0 && (
                      <div className="ops-kitchen-deltas">
                        <p>Cần điều chỉnh</p>
                        <ul className="ops-line-list">
                          {ticket.deltas.map(
                            ({ dishId, name, before, after }) => (
                              <li key={dishId}>
                                <span>{name}</span>
                                <strong>
                                  {after === 0
                                    ? `Bỏ ${before} phần`
                                    : after > before
                                      ? `Thêm ${after - before} phần`
                                      : `Giảm ${before - after} phần`}
                                </strong>
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}
                    {ticket.version !== undefined &&
                      (ticket.kitchenStatus === 'pending' ||
                        ticket.kitchenStatus === 'preparing') &&
                      staff.permissions.includes('kitchen.update') && (
                        <button
                          type="button"
                          className="button secondary"
                          disabled={updateKitchen.isPending}
                          onClick={() => advancePreparation(ticket)}
                        >
                          {ticket.kitchenStatus === 'pending'
                            ? 'Bắt đầu chuẩn bị'
                            : 'Đã chuẩn bị xong'}
                        </button>
                      )}
                    {updateKitchen.isError &&
                      updateKitchen.variables.id === ticket.reservationId && (
                        <Notice tone="warning">
                          {updateKitchen.error instanceof ApiServiceError
                            ? updateKitchen.error.message
                            : 'Chưa cập nhật được trạng thái bếp.'}
                        </Notice>
                      )}
                  </Panel>
                ))}
              </div>
            </section>
          ))}
        </section>
      )}
    </div>
  );
}

type DepositFilter = 'open' | 'all' | Booking['deposit'];

const depositFilters: [DepositFilter, string][] = [
  ['open', 'Cần xử lý'],
  ['all', 'Tất cả giao dịch'],
  ['pending', 'Chờ chuyển cọc'],
  ['review', 'Chờ xác minh'],
  ['exception', 'Cần đối chiếu'],
  ['verified', 'Đã xác minh'],
  ['expired', 'Hết hiệu lực'],
];

export function OpsDeposits() {
  const bookings = useOpsBookings();
  const [params, setParams] = useSearchParams();
  const [feedback, setFeedback] = useState('');
  const depositHeading = useRef<HTMLHeadingElement>(null);
  const openingButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const rawFilter = params.get('status') ?? 'open';
  const filter =
    depositFilters.find(([value]) => value === rawFilter)?.[0] ?? 'open';
  const selectedId = params.get('id');
  const selected = bookings.find((booking) => booking.id === selectedId);
  const rows = bookings
    .filter(
      (booking) =>
        filter === 'all' ||
        (filter === 'open'
          ? booking.deposit !== 'verified'
          : booking.deposit === filter),
    )
    .sort(
      (a, b) =>
        Number(isLateDeposit(b)) - Number(isLateDeposit(a)) ||
        a.date.localeCompare(b.date) ||
        a.time.localeCompare(b.time),
    );

  function select(id: string | null) {
    const next = new URLSearchParams(params);
    if (id) next.set('id', id);
    else next.delete('id');
    setParams(next, { replace: true });
  }

  useEffect(() => {
    if (selectedId || !returnFocus.current) return;
    returnFocus.current = false;
    if (openingButton.current?.isConnected) openingButton.current.focus();
    else depositHeading.current?.focus();
  }, [selectedId]);

  return (
    <div className="ops-stack">
      <PageHead
        title="Đối chiếu cọc"
        description="So khớp số tiền và nội dung chuyển khoản."
      />
      <div className="ops-filters" role="group" aria-label="Bộ lọc tiền cọc">
        <label className="field ops-field">
          <span>Tình trạng cọc</span>
          <select
            className="input"
            value={filter}
            onChange={(event) => {
              setFeedback('');
              setParams({ status: event.target.value }, { replace: true });
            }}
          >
            {depositFilters.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {feedback && <Notice tone="success">{feedback}</Notice>}
      {selectedId && !selected && (
        <Notice tone="warning">
          Không tìm thấy giao dịch cho mã {selectedId}.
        </Notice>
      )}
      <section className="ops-table-panel" aria-labelledby="ops-deposits-title">
        <div className="ops-results-head">
          <h2 id="ops-deposits-title" ref={depositHeading} tabIndex={-1}>
            Giao dịch đặt cọc
          </h2>
          <span role="status">{rows.length} lượt</span>
        </div>
        {rows.length ? (
          <table className="ops-table ops-responsive-table ops-money-table">
            <thead>
              <tr>
                <th scope="col">Mã lượt</th>
                <th scope="col">Khung dùng bữa</th>
                <th scope="col">Dự kiến</th>
                <th scope="col">Thực nhận</th>
                <th scope="col">Tiền cọc</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((booking) => (
                <tr key={booking.id}>
                  <th scope="row">
                    <button
                      className="ops-table-link"
                      type="button"
                      onClick={(event) => {
                        openingButton.current = event.currentTarget;
                        setFeedback('');
                        select(booking.id);
                      }}
                    >
                      {booking.id} <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </th>
                  <td data-label="Khung dùng bữa">
                    {booking.time} <small>{sectionDay(booking.date)}</small>
                  </td>
                  <td data-label="Dự kiến">{money(DEPOSIT_AMOUNT)}</td>
                  <td data-label="Thực nhận">
                    {booking.received === undefined
                      ? 'Chưa ghi nhận'
                      : money(booking.received)}
                  </td>
                  <td data-label="Tiền cọc">
                    <Status value={booking.deposit} kind="deposit" />
                    {isLateDeposit(booking) && (
                      <small className="ops-warn-text">
                        {booking.received === undefined
                          ? 'Quá thời hạn'
                          : 'Tiền đến sau hạn'}
                      </small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty
            title="Chưa có khoản cọc khớp bộ lọc"
            description="Chọn trạng thái cọc khác để xem thêm."
          />
        )}
      </section>
      {selected && (
        <DepositEditor
          key={selected.id}
          booking={selected}
          onClose={() => {
            returnFocus.current = true;
            select(null);
          }}
          onSave={setFeedback}
        />
      )}
    </div>
  );
}

type DepositField = 'transaction' | 'content' | 'amount' | 'reason';
type DepositErrors = Partial<Record<DepositField, string>>;

function depositReference(booking: Booking) {
  return (
    booking.depositEvidence?.transactionId ??
    (booking.received === undefined ? '' : `GD-${booking.id}`)
  );
}

function DepositEditor({
  booking,
  onClose,
  onSave,
}: {
  booking: Booking;
  onClose: () => void;
  onSave: (text: string) => void;
}) {
  const bookings = useOpsBookings();
  const { scenario, role, updateBooking } = useRestaurant();
  const hasReceipt = booking.received !== undefined;
  const late = isLateDeposit(booking);
  const tableChange = booking.history
    .find((entry) => /bàn.*(đã chuyển|đã cấp)/i.test(entry))
    ?.match(/Bàn .*?(?:\.(?=\s|$)|$)/i)?.[0];
  const savedTransaction = depositReference(booking);
  const savedContent =
    booking.depositEvidence?.content ?? (hasReceipt ? booking.id : '');
  const [amount, setAmount] = useState(
    hasReceipt ? String(booking.received) : '',
  );
  const [transaction, setTransaction] = useState(savedTransaction);
  const [content, setContent] = useState(savedContent);
  const [reason, setReason] = useState('');
  const [decision, setDecision] = useState<{
    status: 'verified' | 'exception';
    version: number;
  } | null>(null);
  const [pendingCheck, setPendingCheck] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<DepositErrors>({});
  const [saved, setSaved] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const firstInvalidField = useRef<DepositField | null>(null);
  const returnToForm = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLElement>(null);
  const mayEdit = booking.deposit !== 'verified';
  const transactionId = transaction.trim().toUpperCase();
  const recorded = Number(amount);
  const transactionNote = `Giao dịch ${transactionId} ·`;
  const duplicate =
    transactionId &&
    bookings.some(
      (other) =>
        other.id !== booking.id &&
        other.deposit === 'verified' &&
        transactionId === depositReference(other),
    );

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  useEffect(() => {
    if (decision || pendingCheck || saved) stepRef.current?.focus();
  }, [decision, pendingCheck, saved]);

  useEffect(() => {
    if (!firstInvalidField.current) return;
    const field = formRef.current?.elements.namedItem(
      firstInvalidField.current,
    );
    firstInvalidField.current = null;
    if (field instanceof HTMLElement) field.focus();
  }, [fieldErrors]);

  useEffect(() => {
    if (decision || !returnToForm.current) return;
    returnToForm.current = false;
    formRef.current
      ?.querySelector<HTMLButtonElement>('button[type="submit"]')
      ?.focus();
  }, [decision]);

  function changeField(
    field: DepositField,
    value: string,
    setValue: (next: string) => void,
  ) {
    setValue(value);
    setError('');
    setFieldErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current,
    );
  }

  function fieldAttributes(field: DepositField) {
    const invalid = Boolean(fieldErrors[field]);
    return {
      name: field,
      'aria-labelledby': `ops-deposit-label-${field}`,
      'aria-invalid': invalid || undefined,
      'aria-describedby': invalid ? `ops-deposit-error-${field}` : undefined,
    };
  }

  function fieldError(field: DepositField) {
    return (
      fieldErrors[field] && (
        <span className="ops-field-error" id={`ops-deposit-error-${field}`}>
          {fieldErrors[field]}
        </span>
      )
    );
  }

  function stage(result: 'verified' | 'exception') {
    const nextErrors: DepositErrors = {};
    setError('');
    setSaved('');
    if (result === 'exception' && !reason.trim()) {
      nextErrors.reason = 'Nhập lý do để ghi sai lệch.';
    }
    if (result === 'verified') {
      if (!transactionId)
        nextErrors.transaction = 'Nhập mã giao dịch từ sao kê.';
      else if (duplicate)
        nextErrors.transaction =
          'Mã này đã dùng cho lượt khác. Kiểm tra lại sao kê.';
      if (content.trim().toUpperCase() !== booking.id)
        nextErrors.content = `Nhập đúng mã lượt ${booking.id}.`;
      if (recorded !== DEPOSIT_AMOUNT)
        nextErrors.amount = `Số tiền xác minh phải bằng ${money(DEPOSIT_AMOUNT)}.`;
    }
    if (amount && (!Number.isSafeInteger(recorded) || recorded < 0)) {
      nextErrors.amount = 'Nhập số tiền thực nhận bằng số nguyên từ 0 trở lên.';
    }
    const first = (
      ['transaction', 'content', 'amount', 'reason'] as const
    ).find((field) => nextErrors[field]);
    firstInvalidField.current = first ?? null;
    setFieldErrors(nextErrors);
    if (first) {
      return;
    }
    setDecision({ status: result, version: booking.history.length });
  }

  function save() {
    if (!decision || !mayEdit) return;
    if (decision.version !== booking.history.length) {
      setDecision(null);
      setError('Tiền cọc vừa thay đổi. Kiểm tra lại trước khi lưu.');
      return;
    }
    if (decision.status === 'verified' && duplicate) {
      setDecision(null);
      setError(
        'Mã giao dịch đã được ghi cho lượt khác. Kiểm tra lại bằng chứng.',
      );
      return;
    }
    const confirmed = decision.status === 'verified';
    const auditText = confirmed
      ? `${transactionNote} Xác minh cọc ${money(recorded)} từ sao kê mẫu${late ? ' (sau hạn)' : ''}`
      : `Ghi sai lệch cọc${transactionId ? ` (${transactionId})` : ''}: ${reason.trim()}`;
    const entry = audit(auditText, role);
    updateBooking(
      booking.id,
      {
        deposit: decision.status,
        received: amount ? recorded : booking.received,
        depositEvidence: { transactionId, content: content.trim() },
      },
      entry,
    );
    setDecision(null);
    setReason('');
    if (scenario === 'lost-response') setPendingCheck(entry);
    else
      showResult(
        confirmed
          ? `Đã xác minh cọc cho ${booking.id}.`
          : `Đã lưu sai lệch cọc cho ${booking.id}.`,
      );
  }

  function showResult(text: string) {
    setSaved(text);
    onSave(text);
  }

  function checkResult() {
    if (!pendingCheck || !booking.history.includes(pendingCheck)) {
      setError('Chưa tìm thấy kết quả của giao dịch này. Thử kiểm tra lại.');
      return;
    }
    setPendingCheck(null);
    setError('');
    showResult(`Kết quả đối chiếu của ${booking.id} đã được lưu.`);
  }

  return (
    <Modal title={`Đối chiếu ${booking.id}`} onClose={onClose}>
      <div className="ops-deposit-detail ops-stack">
        <SummaryFields
          fields={[
            [
              'Ngày và khung dùng bữa',
              `${sectionDay(booking.date)} · ${booking.time}`,
            ],
            ['Tiền cọc', <Status value={booking.deposit} kind="deposit" />],
            ['Dự kiến', money(DEPOSIT_AMOUNT)],
            [
              'Thực nhận',
              hasReceipt ? money(booking.received ?? 0) : 'Chưa ghi nhận',
            ],
            ['Đặt chỗ', <Status value={booking.status} kind="booking" />],
            ['Bố trí bàn', reference(booking)],
            [
              'Nguồn đối chiếu',
              hasReceipt || savedTransaction
                ? 'Sao kê ngân hàng mẫu'
                : 'Chưa có bằng chứng giao dịch',
            ],
            ['Mã giao dịch sao kê', savedTransaction || 'Chưa ghi nhận'],
            ['Nội dung chuyển khoản', savedContent || 'Chưa ghi nhận'],
          ]}
        />
        {late && (
          <Notice tone="warning">
            <p>
              {hasReceipt
                ? 'Tiền đến sau thời hạn giữ bàn.'
                : 'Đã hết thời hạn giữ bàn.'}
            </p>
            <p>
              {tableChange ?? 'Kiểm tra bàn trống trước khi liên hệ khách.'}
            </p>
          </Notice>
        )}
        {saved && (
          <section ref={stepRef} tabIndex={-1}>
            <Notice tone="success">{saved}</Notice>
          </section>
        )}
        {pendingCheck ? (
          <section className="ops-stack" ref={stepRef} tabIndex={-1}>
            <Notice tone="warning">
              Chưa nhận được kết quả sau khi lưu. Kiểm tra kết quả trước khi thử
              lại.
            </Notice>
            {error && (
              <div ref={errorRef} tabIndex={-1}>
                <Notice tone="danger">{error}</Notice>
              </div>
            )}
            <button className="button" type="button" onClick={checkResult}>
              Kiểm tra kết quả
            </button>
          </section>
        ) : decision ? (
          <section
            className="ops-deposit-confirm ops-stack"
            aria-label="Xác nhận đối chiếu"
            tabIndex={-1}
            ref={stepRef}
          >
            <h3>
              {decision.status === 'verified'
                ? 'Xác minh đã nhận cọc'
                : 'Lưu sai lệch cọc'}
            </h3>
            <p>
              {decision.status === 'verified'
                ? `Ghi nhận ${money(recorded)} cho ${booking.id}.`
                : `Lý do: ${reason.trim()}`}
            </p>
            {late && <p>Kiểm tra bàn còn trống trước khi hẹn khách.</p>}
            <div className="ops-dialog-actions">
              <button
                className="button secondary"
                type="button"
                onClick={() => {
                  returnToForm.current = true;
                  setDecision(null);
                }}
              >
                Quay lại
              </button>
              <button className="button" type="button" onClick={save}>
                Xác nhận kết quả
              </button>
            </div>
          </section>
        ) : (
          mayEdit && (
            <form
              className="ops-stack"
              ref={formRef}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                stage('verified');
              }}
            >
              <h3>Thông tin giao dịch</h3>
              <label className="field ops-field">
                <span id="ops-deposit-label-transaction">
                  Mã giao dịch sao kê
                </span>
                <input
                  {...fieldAttributes('transaction')}
                  className="input"
                  value={transaction}
                  maxLength={40}
                  onChange={(event) =>
                    changeField(
                      'transaction',
                      event.target.value,
                      setTransaction,
                    )
                  }
                  placeholder="Nhập mã giao dịch"
                />
                {fieldError('transaction')}
              </label>
              <label className="field ops-field">
                <span id="ops-deposit-label-content">
                  Nội dung chuyển khoản
                </span>
                <input
                  {...fieldAttributes('content')}
                  className="input"
                  value={content}
                  maxLength={40}
                  onChange={(event) =>
                    changeField('content', event.target.value, setContent)
                  }
                  placeholder={booking.id}
                />
                {fieldError('content')}
              </label>
              <label className="field ops-field">
                <span id="ops-deposit-label-amount">
                  Số tiền thực nhận (đồng)
                </span>
                <input
                  {...fieldAttributes('amount')}
                  className="input"
                  type="number"
                  step="1"
                  min="0"
                  value={amount}
                  onChange={(event) =>
                    changeField('amount', event.target.value, setAmount)
                  }
                />
                {fieldError('amount')}
              </label>
              <label className="field ops-field">
                <span id="ops-deposit-label-reason">Lý do nếu có sai lệch</span>
                <textarea
                  {...fieldAttributes('reason')}
                  className="input"
                  rows={2}
                  maxLength={200}
                  value={reason}
                  onChange={(event) =>
                    changeField('reason', event.target.value, setReason)
                  }
                />
                {fieldError('reason')}
              </label>
              {error && (
                <div ref={errorRef} tabIndex={-1}>
                  <Notice tone="danger">{error}</Notice>
                </div>
              )}
              <div className="ops-dialog-actions">
                <button
                  className="button secondary"
                  type="button"
                  onClick={() => stage('exception')}
                >
                  Ghi sai lệch
                </button>
                <button className="button" type="submit">
                  Xác minh cọc
                </button>
              </div>
            </form>
          )
        )}
        <DepositAudit booking={booking} />
      </div>
    </Modal>
  );
}

function DepositAudit({ booking }: { booking: Booking }) {
  const entries = booking.history.filter((entry) =>
    /^(giao dịch|ghi sai lệch cọc|tiền đến|xác minh cọc|cọc |đã đối chiếu|khách báo)/i.test(
      entry,
    ),
  );
  return (
    <section className="ops-detail-panel ops-deposit-audit">
      <h3>Lịch sử đối chiếu</h3>
      {entries.length ? (
        <ol className="ops-history">
          {entries.map((entry, index) => (
            <li key={`${index}-${entry}`}>{entry}</li>
          ))}
        </ol>
      ) : (
        <p className="ops-muted">
          {booking.deposit === 'verified'
            ? 'Đã xác minh bằng dữ liệu mẫu.'
            : 'Chưa có cập nhật đối chiếu.'}
        </p>
      )}
    </section>
  );
}

function demoReport(
  inPeriod: Booking[],
): Pick<OpsReportResponse, 'metrics' | 'byStatus'> {
  const byStatus = (Object.keys(bookingLabels) as Booking['status'][]).map(
    (status) => {
      const related = inPeriod.filter((booking) => booking.status === status);
      return {
        status,
        web: related.filter((booking) => booking.source === 'web').length,
        chat: related.filter((booking) => booking.source === 'chat').length,
        total: related.length,
      };
    },
  );
  const guests = inPeriod
    .filter((booking) => booking.status !== 'cancelled')
    .reduce((sum, booking) => sum + booking.guests, 0);
  const noShow =
    byStatus.find(({ status }) => status === 'no-show')?.total ?? 0;
  const evaluable =
    (byStatus.find(({ status }) => status === 'completed')?.total ?? 0) +
    noShow;
  const verified = inPeriod.filter((booking) => booking.deposit === 'verified');
  return {
    byStatus,
    metrics: [
      { key: 'reservations', unit: 'count', value: inPeriod.length },
      { key: 'expected_guests', unit: 'count', value: guests },
      { key: 'no_show_count', unit: 'count', value: noShow },
      {
        key: 'no_show_rate',
        unit: 'ratio',
        value: evaluable ? noShow / evaluable : null,
      },
      { key: 'verified_deposit_count', unit: 'count', value: verified.length },
      {
        key: 'verified_deposit_vnd',
        unit: 'vnd',
        value: verified.reduce(
          (sum, booking) => sum + (booking.received ?? 0),
          0,
        ),
      },
    ],
  };
}

const reportRatio = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const reportReadTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short',
});

export function OpsReports() {
  const bookings = useOpsBookings();
  const [params, setParams] = useSearchParams();
  const defaultDay = bookingUsesApi ? todayAtVenue() : DEMO_DATE;
  const start = params.get('from') ?? defaultDay;
  const end = params.get('to') ?? defaultDay;
  const grouping = params.get('granularity');
  const granularity: ReportGranularity =
    grouping === 'week' || grouping === 'month' ? grouping : 'day';
  const startError = validDate(start) ? undefined : 'Chọn ngày bắt đầu.';
  const rangeDays =
    !startError && validDate(end)
      ? Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1
      : 0;
  const endError = !validDate(end)
    ? 'Chọn ngày kết thúc.'
    : !startError && end < start
      ? 'Ngày kết thúc phải từ ngày bắt đầu trở đi.'
      : bookingUsesApi && rangeDays > 366
        ? 'Khoảng báo cáo tối đa 366 ngày.'
        : undefined;
  const valid = !startError && !endError;
  const filters = { from: start, to: end, granularity };
  const query = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'report', filters],
    queryFn: ({ signal }) => operationsApi.report(filters, signal),
    enabled: bookingUsesApi && valid,
  });
  const data = bookingUsesApi
    ? query.data
    : demoReport(
        valid
          ? bookings.filter(({ date }) => start <= date && date <= end)
          : [],
      );
  const rows = data?.byStatus ?? [];
  const metric = (key: OpsReportResponse['metrics'][number]['key']) =>
    data?.metrics.find((entry) => entry.key === key)?.value ?? null;
  const count = metric('reservations') ?? 0;
  const noShow = metric('no_show_count') ?? 0;
  const evaluated =
    (rows.find(({ status }) => status === 'completed')?.total ?? 0) +
    noShow +
    (bookingUsesApi
      ? (rows.find(({ status }) => status === 'arrived')?.total ?? 0)
      : 0);
  const ratio = metric('no_show_rate');
  const tableUse = metric('table_utilization');
  const stamp = query.data
    ? reportReadTime.format(new Date(query.data.asOf))
    : '';
  const periodLabel =
    start === end
      ? sectionDay(start)
      : `${sectionDay(start)} – ${sectionDay(end)}`;

  const summary = [
    {
      label: 'Lượt đặt',
      value: count,
      unit: 'lượt',
      detail: 'Website và trợ lý AI',
      icon: ClipboardList,
    },
    {
      label: 'Khách dự kiến',
      value: metric('expected_guests') ?? 0,
      unit: 'khách',
      detail: 'Gồm lượt còn hiệu lực và lượt đã ghi kết quả',
      icon: UsersRound,
    },
    {
      label: 'Khách không đến',
      value: noShow,
      unit: 'lượt',
      detail:
        ratio !== null
          ? `Tỷ lệ ${reportRatio.format(ratio)} trên ${evaluated} lượt có kết quả`
          : 'Chưa có lượt nào có kết quả',
      icon: Clock3,
    },
    {
      label: 'Cọc đã xác minh',
      value: money(metric('verified_deposit_vnd') ?? 0),
      detail: `${metric('verified_deposit_count') ?? 0} khoản trong kỳ`,
      icon: CreditCard,
    },
    ...(bookingUsesApi
      ? [
          {
            label: 'Sử dụng bàn',
            value: tableUse === null ? '—' : reportRatio.format(tableUse),
            detail: 'Tính theo bàn đang hoạt động và thời lượng đã xếp trong kỳ',
            icon: Sofa,
          },
          {
            label: 'Giá trị món hoàn thành',
            value: money(metric('completed_preorder_vnd') ?? 0),
            detail: 'Tính theo giá món đã lưu của lượt hoàn thành',
            icon: Utensils,
          },
        ]
      : []),
  ];

  return (
    <div className="ops-stack">
      <PageHead
        title="Báo cáo"
        description="Tổng hợp lượt đặt, kết quả phục vụ và tiền cọc theo ngày dùng bữa."
      />
      <div className="ops-filters" role="group" aria-label="Kỳ báo cáo">
        <DateField
          label="Từ ngày"
          value={validDate(start) ? start : ''}
          error={startError}
          errorId="ops-report-start-error"
          onChange={(from) =>
            setParams({ ...filters, from }, { replace: true })
          }
        />
        <DateField
          label="Đến ngày"
          value={validDate(end) ? end : ''}
          error={endError}
          errorId="ops-report-end-error"
          onChange={(to) => setParams({ ...filters, to }, { replace: true })}
        />
        {bookingUsesApi && (
          <label className="field ops-field">
            <span>Nhóm theo</span>
            <select
              className="input"
              value={granularity}
              onChange={({ target }) =>
                setParams(
                  { ...filters, granularity: target.value },
                  { replace: true },
                )
              }
            >
              <option value="day">Ngày</option>
              <option value="week">Tuần</option>
              <option value="month">Tháng</option>
            </select>
          </label>
        )}
        <button
          type="button"
          className="button tertiary ops-filter-reset"
          onClick={() => setParams({}, { replace: true })}
          disabled={start === defaultDay && end === defaultDay}
        >
          {bookingUsesApi ? 'Về hôm nay' : 'Về kỳ mẫu'}
        </button>
      </div>
      {valid && (
        <section className="ops-stack" aria-labelledby="ops-report-title">
          <div className="ops-results-head ops-report-head">
            <h2 id="ops-report-title">Kỳ {periodLabel}</h2>
            <span>Tính theo ngày dùng bữa{stamp && ` · Đọc lúc ${stamp}`}</span>
          </div>
          {bookingUsesApi && query.isPending ? (
            <Loading label="Đang tải báo cáo…" />
          ) : bookingUsesApi && query.isError ? (
            <OperationsReadError
              error={query.error}
              retry={() => void query.refetch()}
            />
          ) : count === 0 ? (
            <Panel>
              <Empty
                title="Kỳ này chưa có dữ liệu"
                description="Chọn khoảng ngày khác."
              />
            </Panel>
          ) : (
            <>
              <div className="ops-metrics">
                {summary.map(({ label, value, unit, detail, icon: Icon }) => (
                  <Panel key={label} className="ops-metric">
                    <span className="ops-metric-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <h3>{label}</h3>
                    <p className="ops-metric-value">
                      {value} {unit && <small>{unit}</small>}
                    </p>
                    <p className="ops-muted">{detail}</p>
                  </Panel>
                ))}
              </div>
              <section
                className="ops-table-panel"
                aria-labelledby="ops-report-breakdown"
              >
                <div className="ops-results-head">
                  <h2 id="ops-report-breakdown">Chi tiết theo trạng thái</h2>
                  <span>Số lượt đặt</span>
                </div>
                <table className="ops-table ops-report-table">
                  <thead>
                    <tr>
                      <th scope="col">Tình trạng</th>
                      <th scope="col">Website</th>
                      <th scope="col">Trợ lý AI</th>
                      <th scope="col">Tổng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ status, web, chat, total }) => (
                      <tr key={status}>
                        <th scope="row">{bookingLabels[status]}</th>
                        <td>{web}</td>
                        <td>{chat}</td>
                        <td>{total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
              {query.data?.buckets?.length ? (
                <Panel>
                  <h2>
                    Lượt đặt theo{' '}
                    {granularity === 'week'
                      ? 'tuần'
                      : granularity === 'month'
                        ? 'tháng'
                        : 'ngày'}
                  </h2>
                  <ul className="ops-line-list">
                    {query.data.buckets.map(({ date, reservations }) => (
                      <li key={date}>
                        <span>{displayDate(date)}</span>
                        <strong>{reservations} lượt</strong>
                      </li>
                    ))}
                  </ul>
                </Panel>
              ) : null}
              {query.data?.topDishes?.length ? (
                <Panel>
                  <h2>Món được đặt nhiều</h2>
                  <ul className="ops-line-list">
                    {query.data.topDishes.map(({ dishId, name, quantity }) => (
                      <li key={dishId}>
                        <span>{name}</span>
                        <strong>{quantity} phần</strong>
                      </li>
                    ))}
                  </ul>
                </Panel>
              ) : null}
            </>
          )}
        </section>
      )}
    </div>
  );
}
