import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useRestaurant } from '../../app/restaurant-context';
import { menuUsesApi } from '../../api/menu-api';
import type { Dish } from '../../shared/model';
import { Empty } from '../../shared/ui';
import { DishCard, DishDetails, MenuRefreshNotice } from './dish-ui';

function fold(value: string) {
  return value
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd');
}

function CatalogCategories({
  categories,
  selected,
  onSelect,
}: {
  categories: string[];
  selected: string;
  onSelect: (name: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({
    overflow: false,
    left: false,
    right: false,
  });

  useEffect(() => {
    const rail = railRef.current;
    const strip = stripRef.current;
    const list = listRef.current;
    if (!rail || !strip || !list) return;

    const sync = () => {
      const overflow = list.scrollWidth > rail.clientWidth + 1;
      const left = overflow && strip.scrollLeft > 1;
      const right =
        overflow &&
        strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
      setEdges((current) =>
        current.overflow === overflow &&
        current.left === left &&
        current.right === right
          ? current
          : { overflow, left, right },
      );
    };

    sync();
    const resizeObserver = new ResizeObserver(sync);
    resizeObserver.observe(rail);
    resizeObserver.observe(strip);
    resizeObserver.observe(list);
    strip.addEventListener('scroll', sync, { passive: true });
    return () => {
      resizeObserver.disconnect();
      strip.removeEventListener('scroll', sync);
    };
  }, []);

  function scrollCategories(direction: -1 | 1) {
    const strip = stripRef.current;
    if (strip) strip.scrollBy({ left: direction * strip.clientWidth * 0.75 });
  }

  return (
    <div className="container catalog-category-rail" ref={railRef}>
      {edges.overflow && (
        <button
          type="button"
          className="icon-button catalog-category-arrow"
          aria-label="Xem nhóm món trước"
          disabled={!edges.left}
          onClick={() => scrollCategories(-1)}
        >
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
      )}
      <div className="catalog-category-strip" ref={stripRef}>
        <div
          className="catalog-category-list"
          role="group"
          aria-label="Nhóm món"
          ref={listRef}
        >
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              className="catalog-category"
              aria-pressed={name === selected}
              onClick={() => onSelect(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {edges.overflow && (
        <button
          type="button"
          className="icon-button catalog-category-arrow"
          aria-label="Xem nhóm món tiếp theo"
          disabled={!edges.right}
          onClick={() => scrollCategories(1)}
        >
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function Catalog() {
  const {
    dishes,
    scenario,
    setScenario,
    menuStatus: queryStatus,
    menuRefreshFailed,
    retryMenu,
  } = useRestaurant();
  const [params, setParams] = useSearchParams();
  const [demoStatus, setDemoStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const menuStatus = menuUsesApi ? queryStatus : demoStatus;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const categoryBar = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const visibleDishes =
    !menuUsesApi && scenario === 'empty'
      ? []
      : dishes.filter((dish) => dish.published);
  const categories = [
    'Tất cả',
    ...new Set(visibleDishes.map((dish) => dish.category)),
  ];
  const searchText = fold(query.trim());
  const groups = new Map<string, Dish[]>();
  for (const dish of visibleDishes) {
    if (category !== 'Tất cả' && dish.category !== category) continue;
    if (!fold(dish.name).includes(searchText)) continue;
    const group = groups.get(dish.category);
    if (group) group.push(dish);
    else groups.set(dish.category, [dish]);
  }
  const selected =
    menuStatus === 'ready'
      ? visibleDishes.find((dish) => dish.id === params.get('mon'))
      : undefined;

  useEffect(() => {
    if (menuUsesApi || demoStatus !== 'loading') return;
    const timer = window.setTimeout(
      () => {
        setDemoStatus(scenario === 'menu-error' ? 'error' : 'ready');
      },
      scenario === 'menu-error' ? 360 : 160,
    );
    return () => window.clearTimeout(timer);
  }, [demoStatus, scenario]);

  function selectCategory(name: string) {
    setCategory(name);
    const bar = categoryBar.current;
    const resultList = results.current;
    if (
      bar &&
      resultList &&
      resultList.getBoundingClientRect().top <
        bar.getBoundingClientRect().bottom
    ) {
      resultList.scrollIntoView({ block: 'start' });
    }
  }

  return (
    <div className="catalog-page">
      <header className="catalog-intro">
        <div className="container catalog-intro-inner">
          <div>
            <h1>Thực đơn</h1>
            {!menuUsesApi && (
              <p>Giá và tình trạng món dùng để thử đặt trước.</p>
            )}
          </div>
          <label className="catalog-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm món"
              placeholder="Tìm món"
              value={query}
              disabled={menuStatus !== 'ready'}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
      </header>
      <div
        className="catalog-category-bar"
        ref={categoryBar}
        inert={menuStatus !== 'ready'}
      >
        <CatalogCategories
          categories={categories}
          selected={category}
          onSelect={selectCategory}
        />
      </div>
      <div
        className="container catalog-results"
        aria-busy={menuStatus === 'loading'}
        tabIndex={-1}
        ref={results}
      >
        {menuRefreshFailed && <MenuRefreshNotice retry={retryMenu} />}
        {menuStatus === 'loading' ? (
          <section className="catalog-group" role="status">
            <h2>Đang tải thực đơn…</h2>
            <div className="dish-grid catalog-dishes" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => (
                <div className="catalog-skeleton-card" key={item}>
                  <div className="dish-photo" />
                  <div className="dish-body catalog-skeleton-copy">
                    <span />
                    <span />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : menuStatus === 'error' ? (
          <Empty
            title="Chưa tải được thực đơn"
            description="Thử tải thực đơn lại."
            action={
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  if (menuUsesApi) retryMenu();
                  else {
                    setScenario('normal');
                    setDemoStatus('loading');
                  }
                  results.current?.focus({ preventScroll: true });
                }}
              >
                Thử lại
              </button>
            }
          />
        ) : groups.size > 0 ? (
          [...groups].map(([name, group]) => (
            <section key={name} className="catalog-group" aria-label={name}>
              <h2>{name}</h2>
              <div className="dish-grid catalog-dishes">
                {group.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    link={`?mon=${dish.id}`}
                    showCategory={false}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <Empty
            title={
              visibleDishes.length
                ? 'Chưa có món phù hợp'
                : 'Thực đơn đang trống'
            }
            description={
              visibleDishes.length
                ? 'Thử tên món khác hoặc đổi nhóm món.'
                : menuUsesApi
                  ? 'Nhà hàng chưa công bố món nào.'
                  : 'Chọn «Xem tất cả món» để mở lại thực đơn mẫu.'
            }
            action={
              (visibleDishes.length > 0 || !menuUsesApi) && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setQuery('');
                    selectCategory('Tất cả');
                    if (scenario === 'empty') setScenario('normal');
                  }}
                >
                  Xem tất cả món
                </button>
              )
            }
          />
        )}
      </div>
      {selected && (
        <DishDetails
          dish={selected}
          close={() =>
            setParams(
              (current) => {
                const next = new URLSearchParams(current);
                next.delete('mon');
                return next;
              },
              { replace: true },
            )
          }
          action={
            selected.available && (
              <Link className="button" to="/dat-ban">
                Đặt bàn để chọn món
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
