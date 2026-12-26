import { useRef, useState } from 'react';
import { CalendarDays, Flame, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { bookingUsesApi } from '../api/booking-api';
import { ChatWidget } from '../features/chat/chat';
import { TemporaryBill } from '../features/preorder/temporary-bill';
import { useRestaurant } from './restaurant-context';
import '../features/menu/catalog.css';

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Nhà hàng Ba Anh Em, trang chủ">
      <span className="brand-icon">
        <Flame size={22} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="brand-copy">
        <span className="brand-name">Ba Anh Em</span>
        <span className="brand-caption">Nhà hàng món Việt</span>
      </span>
    </Link>
  );
}

const navigationLinks: readonly (readonly [string, string, boolean])[] = [
  ['/', 'Trang chủ', false],
  ['/thuc-don', 'Thực đơn', false],
  ['/tra-cuu-dat-cho', 'Tra cứu đặt chỗ', true],
  ['/dat-tiec', 'Đặt tiệc', true],
  ['/danh-gia', 'Đánh giá', true],
  ...(bookingUsesApi ? ([['/tai-khoan', 'Tài khoản', false]] as const) : []),
];

function NavigationLinks() {
  const { setExpanded } = useRestaurant();

  return navigationLinks.map(([to, label, expandsDemo]) => (
    <NavLink
      key={to}
      to={to}
      end
      onClick={expandsDemo ? () => setExpanded(true) : undefined}
    >
      {label}
    </NavLink>
  ));
}

export function PublicLayout() {
  const { key } = useLocation();
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const open = menuAt === key;

  return (
    <div className="public-shell">
      <a href="#prototype-content" className="skip-link">
        Đến nội dung chính
      </a>
      <header className="public-header">
        <div className="container header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Điều hướng chính">
            <NavigationLinks />
          </nav>
          <div className="header-actions">
            <TemporaryBill />
            <Link to="/dat-ban" className="button header-book">
              <CalendarDays size={17} aria-hidden="true" /> Đặt bàn
            </Link>
            <button
              ref={menuButton}
              type="button"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Đóng điều hướng' : 'Mở điều hướng'}
              className="icon-button menu-toggle"
              onClick={() => setMenuAt(open ? null : key)}
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
          {open && (
            <nav
              id="mobile-nav"
              className="mobile-nav"
              aria-label="Điều hướng di động"
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                setMenuAt(null);
                menuButton.current?.focus();
              }}
            >
              <NavigationLinks />
            </nav>
          )}
        </div>
      </header>
      <main id="prototype-content" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <Brand />
          <nav aria-label="Liên kết cuối trang">
            <Link to="/thuc-don">Thực đơn</Link>
            <Link to="/dat-ban">Đặt bàn</Link>
            {bookingUsesApi && <Link to="/tai-khoan">Tài khoản</Link>}
          </nav>
        </div>
      </footer>
      <ChatWidget />
    </div>
  );
}
