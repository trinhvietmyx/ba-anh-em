import { lazy, useEffect, useRef, type ComponentType } from 'react';
import {
  Link,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from 'react-router';
import { Empty } from '../shared/ui';
import { useRestaurant } from '../app/restaurant-context';
import { menuUsesApi } from '../api/menu-api';
import { bookingUsesApi } from '../api/booking-api';
import { RouteFrame } from './route-frame';

function screen<
  Name extends string,
  Module extends Record<Name, ComponentType>,
>(load: () => Promise<Module>, name: Name) {
  return lazy(async () => ({ default: (await load())[name] }));
}

const booking = () => import('../features/booking/booking');
const extensions = () => import('../features/extensions/extensions');
const operations = () => import('../features/operations/operations');
const liveReservations = () =>
  import('../features/operations/live-ops-reservations');

const PublicLayout = screen(
  () => import('../app/public-layout'),
  'PublicLayout',
);
const Home = screen(() => import('../features/home/home'), 'Home');
const Catalog = screen(() => import('../features/menu/catalog'), 'Catalog');
const BookingPage = screen(booking, 'BookingPage');
const BookingResult = screen(booking, 'BookingResult');
const DepositPage = screen(booking, 'DepositPage');
const LiveBookingLookup = screen(booking, 'LiveBookingLookup');
const Preorder = screen(booking, 'Preorder');
const LiveDeposit = screen(
  () => import('../features/booking/live-deposit'),
  'LiveDeposit',
);
const BookingLookup = screen(extensions, 'BookingLookup');
const CustomerAccount = screen(
  () => import('../features/customer/customer-account'),
  'CustomerAccount',
);
const ChangeBooking = screen(extensions, 'ChangeBooking');
const EventOperations = screen(extensions, 'EventOperations');
const EventRequest = screen(extensions, 'EventRequest');
const MenuAdmin = screen(extensions, 'MenuAdmin');
const MenuCategories = screen(
  () => import('../features/operations/menu-categories'),
  'MenuCategories',
);
const ReviewForm = screen(extensions, 'ReviewForm');
const ReviewOperations = screen(extensions, 'ReviewOperations');
const LiveEventRequest = screen(
  () => import('../features/extensions/live-events'),
  'LiveEventRequest',
);
const LiveReviews = screen(
  () => import('../features/extensions/live-reviews'),
  'LiveReviews',
);
const moderation = () => import('../features/extensions/live-moderation');
const LiveEventOperations = screen(moderation, 'LiveEventOperations');
const LiveReviewOperations = screen(moderation, 'LiveReviewOperations');
const OpsDeposits = screen(operations, 'OpsDeposits');
const OpsDetail = screen(operations, 'OpsDetail');
const OpsFloor = screen(operations, 'OpsFloor');
const OpsKitchen = screen(operations, 'OpsKitchen');
const OpsLayout = screen(operations, 'OpsLayout');
const OpsList = screen(operations, 'OpsList');
const OpsReports = screen(operations, 'OpsReports');
const OpsRegister = screen(operations, 'OpsRegister');
const OpsSignIn = screen(operations, 'OpsSignIn');
const LiveOpsDetail = screen(liveReservations, 'LiveOpsDetail');
const LiveOpsList = screen(liveReservations, 'LiveOpsList');
const LiveOpsChanges = screen(
  () => import('../features/operations/live-ops-changes'),
  'LiveOpsChanges',
);
const LiveOpsFloor = screen(
  () => import('../features/operations/live-ops-floor'),
  'LiveOpsFloor',
);
const TableCatalog = screen(
  () => import('../features/operations/table-catalog'),
  'TableCatalog',
);
const LiveOpsDeposits = screen(
  () => import('../features/operations/live-ops-deposits'),
  'LiveOpsDeposits',
);
const StaffAccounts = screen(
  () => import('../features/operations/staff-accounts'),
  'StaffAccounts',
);

function RouteOutlet() {
  const context = useOutletContext();
  return (
    <RouteFrame>
      <Outlet context={context} />
    </RouteFrame>
  );
}

function RoutePosition() {
  const { pathname } = useLocation();
  const { retryMenu } = useRestaurant();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (
      menuUsesApi &&
      ['', '/thuc-don', '/dat-ban/chon-mon', '/tro-ly'].includes(
        pathname.replace(/\/$/, ''),
      )
    )
      retryMenu();
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]')) {
      document
        .querySelector<HTMLElement>('#prototype-content, #ops-main')
        ?.focus({ preventScroll: true });
    }
  }, [pathname, retryMenu]);
  return null;
}

function Recovery() {
  return (
    <div className="container public-page">
      <Empty
        headingLevel={1}
        title="Không tìm thấy trang"
        description="Kiểm tra đường dẫn hoặc về trang chủ."
        action={
          <Link className="button" to="/">
            Về trang chủ
          </Link>
        }
      />
    </div>
  );
}

export function AppRoutes() {
  return (
    <>
      <RoutePosition />
      <RouteFrame>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route element={<RouteOutlet />}>
              <Route index element={<Home />} />
              <Route path="thuc-don" element={<Catalog />} />
              <Route path="dat-ban" element={<BookingPage />} />
              <Route path="dat-ban/chon-mon" element={<Preorder />} />
              <Route
                path="dat-ban/dat-coc"
                element={bookingUsesApi ? <LiveDeposit /> : <DepositPage />}
              />
              <Route path="dat-ban/ket-qua" element={<BookingResult />} />
              <Route path="tro-ly" element={<Home />} />
              {bookingUsesApi && (
                <Route path="tai-khoan" element={<CustomerAccount />} />
              )}
              <Route
                path="tra-cuu-dat-cho"
                element={
                  bookingUsesApi ? <LiveBookingLookup /> : <BookingLookup />
                }
              />
              <Route
                path="dat-tiec"
                element={
                  bookingUsesApi ? <LiveEventRequest /> : <EventRequest />
                }
              />
              <Route
                path="danh-gia"
                element={bookingUsesApi ? <LiveReviews /> : <ReviewForm />}
              />
              <Route path="*" element={<Recovery />} />
            </Route>
          </Route>
          <Route path="van-hanh/dang-nhap" element={<OpsSignIn />} />
          <Route path="van-hanh/dang-ky" element={<OpsRegister />} />
          <Route path="van-hanh" element={<OpsLayout />}>
            <Route element={<RouteOutlet />}>
              <Route
                path="dat-cho"
                element={bookingUsesApi ? <LiveOpsList /> : <OpsList />}
              />
              <Route
                path="dat-cho/:id"
                element={bookingUsesApi ? <LiveOpsDetail /> : <OpsDetail />}
              />
              <Route
                path="so-do-ban"
                element={bookingUsesApi ? <LiveOpsFloor /> : <OpsFloor />}
              />
              {bookingUsesApi && (
                <Route path="so-do-ban/danh-muc" element={<TableCatalog />} />
              )}
              <Route path="chuan-bi-bep" element={<OpsKitchen />} />
              <Route
                path="dat-coc"
                element={bookingUsesApi ? <LiveOpsDeposits /> : <OpsDeposits />}
              />
              <Route path="bao-cao" element={<OpsReports />} />
              <Route path="tai-khoan" element={<StaffAccounts />} />
              <Route path="thuc-don" element={<MenuAdmin />} />
              {menuUsesApi && (
                <Route path="thuc-don/danh-muc" element={<MenuCategories />} />
              )}
              <Route
                path="dat-cho/:id/doi-huy"
                element={
                  bookingUsesApi ? <LiveOpsChanges /> : <ChangeBooking />
                }
              />
              <Route
                path="dat-tiec"
                element={
                  bookingUsesApi ? <LiveEventOperations /> : <EventOperations />
                }
              />
              <Route
                path="danh-gia"
                element={
                  bookingUsesApi ? (
                    <LiveReviewOperations />
                  ) : (
                    <ReviewOperations />
                  )
                }
              />
            </Route>
          </Route>
        </Routes>
      </RouteFrame>
    </>
  );
}
