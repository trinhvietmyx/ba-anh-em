import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import type { Role } from '../shared/access.ts';
import {
  BOOKINGS,
  DISHES,
  MAX_DISH_QUANTITY,
  SCENARIOS,
  type Booking,
  type BookingDraft,
  type Dish,
  type Scenario,
} from '../shared/model.ts';
import { createMockRestaurantApi } from '../api/mock-restaurant-api.ts';
import { bookingUsesApi } from '../api/booking-api';
import { menuApi, publishedMenuKey, menuUsesApi } from '../api/menu-api';

const menuQueryKey = ['restaurant', 'menu'] as const;
const reservationsQueryKey = ['restaurant', 'reservations'] as const;
const pagesWithMenu = new Set([
  '',
  '/thuc-don',
  '/tro-ly',
  '/dat-ban/chon-mon',
]);
const draftQuantitiesStorageKey = 'bae-draft-dish-quantities';

function readDraftQuantities(): Record<string, number> {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(draftQuantitiesStorageKey) ?? 'null',
    );
    if (!stored || typeof stored !== 'object' || Array.isArray(stored))
      return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([, quantity]) =>
          Number.isInteger(quantity) &&
          quantity > 0 &&
          quantity <= MAX_DISH_QUANTITY,
      ),
    );
  } catch {
    return {};
  }
}

interface RestaurantContextValue {
  bookings: Booking[];
  dishes: Dish[];
  menuStatus: 'loading' | 'ready' | 'error';
  menuRefreshFailed: boolean;
  retryMenu(): void;
  setDishes: Dispatch<SetStateAction<Dish[]>>;
  draftQuantities: Record<string, number>;
  setDraftQuantities: Dispatch<SetStateAction<Record<string, number>>>;
  changeDraftQuantity(dishId: string, delta: 1 | -1): void;
  role: Role;
  setRole: Dispatch<SetStateAction<Role>>;
  expanded: boolean;
  setExpanded: Dispatch<SetStateAction<boolean>>;
  scenario: Scenario;
  setScenario: Dispatch<SetStateAction<Scenario>>;
  activeBooking: Booking | undefined;
  setActiveId: Dispatch<SetStateAction<string | null>>;
  createBooking(draft: BookingDraft): Promise<Booking | null>;
  updateBooking(
    id: string,
    patch: Partial<Booking>,
    note?: string,
  ): Promise<void>;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { pathname, state } = useLocation();
  const path = pathname.replace(/\/+$/, '');
  const [fixtures] = useState(() =>
    menuUsesApi && bookingUsesApi ? undefined : createMockRestaurantApi(),
  );
  const [draftQuantities, setDraftQuantities] = useState(readDraftQuantities);
  const isOperationsPath = /^\/van-hanh(?:\/|$)/.test(path);
  const hasDraftItems = Object.keys(draftQuantities).length > 0;
  const publicMenuNeeded =
    pagesWithMenu.has(path) ||
    (path === '/dat-ban' && state?.reviewPreorder === true) ||
    (!isOperationsPath && hasDraftItems) ||
    (!bookingUsesApi && !isOperationsPath);
  useEffect(() => {
    try {
      if (Object.keys(draftQuantities).length)
        sessionStorage.setItem(
          draftQuantitiesStorageKey,
          JSON.stringify(draftQuantities),
        );
      else sessionStorage.removeItem(draftQuantitiesStorageKey);
    } catch {
      // The draft remains available in memory when storage is unavailable.
    }
  }, [draftQuantities]);
  const [role, setRole] = useState<Role>('customer');
  const [expanded, setExpanded] = useState(false);
  const [scenario, setScenario] = useState<Scenario>(() => {
    if (!import.meta.env.DEV || !fixtures) return 'normal';
    const requested = new URLSearchParams(window.location.search).get(
      'kich-ban',
    );
    return SCENARIOS.find((option) => option === requested) ?? 'normal';
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const menu = useQuery({
    queryKey: menuUsesApi ? publishedMenuKey : menuQueryKey,
    enabled: !menuUsesApi || publicMenuNeeded,
    queryFn: ({ signal }) =>
      menuUsesApi ? menuApi.listPublished(signal) : (fixtures?.getMenu() ?? []),
    initialData: menuUsesApi ? undefined : DISHES,
    staleTime: menuUsesApi ? 0 : Infinity,
    retry: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: menuUsesApi,
  });
  const { refetch: refetchMenu } = menu;
  const retryMenu = useCallback(() => {
    void refetchMenu({ cancelRefetch: false });
  }, [refetchMenu]);
  const reservations = useQuery({
    queryKey: reservationsQueryKey,
    queryFn: () => fixtures?.getReservations() ?? [],
    enabled: !bookingUsesApi,
    initialData: bookingUsesApi ? undefined : BOOKINGS,
    staleTime: Infinity,
    refetchOnMount: 'always',
  });

  function setDishes(action: SetStateAction<Dish[]>) {
    if (menuUsesApi || !fixtures) return;
    const current = queryClient.getQueryData<Dish[]>(menuQueryKey) ?? DISHES;
    const next = typeof action === 'function' ? action(current) : action;
    queryClient.setQueryData(menuQueryKey, next);
    void fixtures.replaceMenu(next).then((saved) => {
      queryClient.setQueryData(menuQueryKey, saved);
    });
  }

  function changeDraftQuantity(dishId: string, delta: 1 | -1) {
    if (
      delta > 0 &&
      ((!menuUsesApi && scenario === 'empty') ||
        !dishes.some(
          (dish) => dish.id === dishId && dish.published && dish.available,
        ))
    )
      return;

    setDraftQuantities((current) => {
      const quantity = Math.max(
        0,
        Math.min(MAX_DISH_QUANTITY, (current[dishId] ?? 0) + delta),
      );
      if (!quantity) {
        const next = { ...current };
        delete next[dishId];
        return next;
      }
      return { ...current, [dishId]: quantity };
    });
  }

  async function createBooking(draft: BookingDraft) {
    if (bookingUsesApi || !fixtures) return null;
    const booking = await fixtures.createReservation(draft);
    if (booking) {
      await queryClient.invalidateQueries({ queryKey: reservationsQueryKey });
      setActiveId(booking.id);
    }
    return booking;
  }

  async function updateBooking(
    id: string,
    patch: Partial<Booking>,
    note?: string,
  ) {
    if (bookingUsesApi || !fixtures) return;
    await fixtures.updateReservation(id, patch, note);
    await queryClient.invalidateQueries({ queryKey: reservationsQueryKey });
  }

  const bookings = reservations.data ?? [];
  const dishes = menu.data ?? [];
  const initialMenuError = menu.isLoadingError && !menu.isFetching;

  return (
    <RestaurantContext.Provider
      value={{
        bookings,
        dishes,
        menuStatus:
          menu.data !== undefined
            ? 'ready'
            : initialMenuError
              ? 'error'
              : 'loading',
        menuRefreshFailed: menu.isRefetchError,
        retryMenu,
        setDishes,
        draftQuantities,
        setDraftQuantities,
        changeDraftQuantity,
        role,
        setRole,
        expanded,
        setExpanded,
        scenario,
        setScenario,
        activeBooking: bookings.find((booking) => booking.id === activeId),
        setActiveId,
        createBooking,
        updateBooking,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  const context = useContext(RestaurantContext);
  if (!context) throw new Error('RestaurantProvider is required');
  return context;
}
