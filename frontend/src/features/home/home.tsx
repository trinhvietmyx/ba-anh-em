import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router';
import { DishCard, DishDetails, MenuRefreshNotice } from '../menu/dish-ui';
import { useRestaurant } from '../../app/restaurant-context';
import { menuUsesApi } from '../../api/menu-api';
import { Empty } from '../../shared/ui';
import { MAX_DISH_QUANTITY, type Dish } from '../../shared/model';
import './home.css';

const demoFeaturedIds = [
  'ga-nuong-la-chanh',
  'lau-bo-sa-te',
  'goi-buoi-tom',
  'suon-nuong',
  'tom-nuong-muoi-ot',
  'ca-kho-to',
];

export function Home() {
  const { dishes, scenario, menuStatus, menuRefreshFailed, retryMenu } =
    useRestaurant();
  const featured = menuUsesApi
    ? dishes.filter((dish) => dish.published).slice(0, 6)
    : scenario === 'empty'
      ? []
      : demoFeaturedIds.flatMap((id) =>
          dishes.filter((dish) => dish.id === id && dish.published),
        );

  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-title">
        <img
          className="home-hero-photo"
          src="/images/hero-ban-mon-viet.webp"
          width={1536}
          height={1024}
          alt=""
          fetchPriority="high"
        />
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <p>Nhà hàng món Việt</p>
            <h1 id="home-title">Ba Anh Em</h1>
            <div className="home-hero-actions">
              <Link className="button" to="/dat-ban">
                <CalendarDays size={18} aria-hidden="true" /> Đặt bàn
              </Link>
              <Link className="button secondary" to="/thuc-don">
                Xem thực đơn <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {menuRefreshFailed && (
        <div className="container home-featured">
          <MenuRefreshNotice retry={retryMenu} />
        </div>
      )}
      {featured.length > 0 && <FeaturedDishes dishes={featured} />}
      {menuUsesApi && menuStatus === 'error' && (
        <div className="container home-featured">
          <Empty
            title="Chưa tải được thực đơn"
            action={
              <button
                className="button secondary"
                type="button"
                onClick={retryMenu}
              >
                Thử lại
              </button>
            }
          />
        </div>
      )}

      <section className="home-booking" aria-labelledby="home-booking-heading">
        <div className="home-booking-copy">
          <h2 id="home-booking-heading">Đặt bàn trước khi đến</h2>
          <p>Chọn ngày, giờ và số khách. Bạn có thể chọn món trước.</p>
          <Link className="button" to="/dat-ban">
            <CalendarDays size={18} aria-hidden="true" /> Đặt bàn
          </Link>
        </div>
        <img
          className="home-booking-photo"
          src="/images/table.jpg"
          width={1448}
          height={1086}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </section>
    </div>
  );
}

function FeaturedDishes({ dishes }: { dishes: Dish[] }) {
  const { draftQuantities, changeDraftQuantity } = useRestaurant();
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dishCount = dishes.length;
  const selected = dishes.find((dish) => dish.id === selectedId);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const sync = () => {
      const previous = rail.scrollLeft > 1;
      const next = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1;
      setEdges((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    };

    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(rail);
    rail.addEventListener('scroll', sync, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener('scroll', sync);
    };
  }, [dishCount]);

  function move(direction: -1 | 1) {
    const rail = railRef.current;
    if (!rail || !(direction === -1 ? edges.previous : edges.next)) return;
    rail.scrollBy({ left: direction * rail.clientWidth });
  }

  return (
    <section
      className="container home-featured"
      aria-labelledby="home-featured-heading"
    >
      <div className="home-featured-head">
        <h2 id="home-featured-heading">Món nổi bật</h2>
        <div
          className="home-featured-controls"
          role="group"
          aria-label="Điều hướng món nổi bật"
        >
          <button
            type="button"
            className="icon-button"
            aria-label="Xem món trước"
            aria-controls="home-featured-dishes"
            aria-disabled={!edges.previous}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Xem món tiếp theo"
            aria-controls="home-featured-dishes"
            aria-disabled={!edges.next}
            onClick={() => move(1)}
          >
            <ChevronRight size={21} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="home-dish-rail" id="home-featured-dishes" ref={railRef}>
        {dishes.map((dish) => (
          <DishCard
            key={dish.id}
            dish={dish}
            onOpen={() => setSelectedId(dish.id)}
            showCategory={false}
          />
        ))}
      </div>
      {selected && (
        <DishDetails
          dish={selected}
          close={() => setSelectedId(null)}
          action={
            selected.available && (
              <button
                type="button"
                className="button"
                disabled={
                  (draftQuantities[selected.id] ?? 0) >= MAX_DISH_QUANTITY
                }
                onClick={() => {
                  changeDraftQuantity(selected.id, 1);
                  setSelectedId(null);
                }}
              >
                <Plus size={18} aria-hidden="true" /> Thêm vào giỏ
              </button>
            )
          }
        />
      )}
    </section>
  );
}
