import { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useRestaurant } from '../../app/restaurant-context';
import {
  bookingApi,
  guestBookingKey,
  type PreorderInput,
  type SavedBooking,
} from '../../api/booking-api';
import { ApiServiceError } from '../../api/contracts';
import { menuApi, publishedMenuKey } from '../../api/menu-api';
import {
  MAX_DISH_QUANTITY,
  money,
  preparePreorder,
  type Dish,
} from '../../shared/model';
import { Badge, DishImage, Empty, Notice, Panel } from '../../shared/ui';
import { BookingFrame, BookingReadFeedback } from './booking-ui';

type Attempt = {
  key: string;
  input: PreorderInput;
  total: number;
  csrfToken?: string;
};

const resultPath = (reference: string) =>
  `/dat-ban/ket-qua?id=${encodeURIComponent(reference)}`;

export function LivePreorder({ reference }: { reference: string }) {
  const booking = useQuery({
    queryKey: guestBookingKey(reference),
    queryFn: ({ signal }) => bookingApi.get(reference, signal),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: ({ state }) =>
      state.data?.status === 'pending' ? 30_000 : false,
  });
  const menu = useQuery({
    queryKey: publishedMenuKey,
    queryFn: ({ signal }) => menuApi.listPublished(signal),
    retry: false,
    refetchOnWindowFocus: true,
  });
  const forbidden =
    booking.error instanceof ApiServiceError &&
    [401, 403, 404].includes(booking.error.status);

  if (booking.isPending || menu.isPending)
    return (
      <BookingFrame title="Chọn món trước">
        <Panel>
          <BookingReadFeedback pending title="Đang tải món đặt trước…" />
        </Panel>
      </BookingFrame>
    );
  if (!booking.data || forbidden) {
    return (
      <BookingFrame title="Chọn món trước" compact>
        <Panel>
          <BookingReadFeedback
            title="Chưa tải được lượt đặt"
            error={booking.error}
            retry={() => void booking.refetch()}
          />
        </Panel>
      </BookingFrame>
    );
  }
  if (!menu.data) {
    return (
      <BookingFrame title="Chọn món trước" compact>
        <Panel>
          <Empty
            title="Chưa tải được thực đơn"
            action={
              <button
                className="button"
                type="button"
                onClick={() => void menu.refetch()}
              >
                Tải lại thực đơn
              </button>
            }
          />
        </Panel>
      </BookingFrame>
    );
  }
  return (
    <LivePreorderForm
      key={reference}
      latest={booking.data}
      dishes={menu.data}
      menuFailed={menu.isError}
      refreshMenu={() => void menu.refetch()}
      refreshBooking={() => void booking.refetch()}
    />
  );
}

function LivePreorderForm({
  latest,
  dishes,
  menuFailed,
  refreshMenu,
  refreshBooking,
}: {
  latest: SavedBooking;
  dishes: Dish[];
  menuFailed: boolean;
  refreshMenu: () => void;
  refreshBooking: () => void;
}) {
  const queryClient = useQueryClient();
  const { draftQuantities, setDraftQuantities } = useRestaurant();
  const [baseline, setBaseline] = useState(latest);
  const [initial] = useState(() =>
    preparePreorder(latest.items, dishes, draftQuantities),
  );
  const [quantities, setQuantities] = useState(initial.quantities);
  const transferred = useRef(initial.transferred);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const attempt = useRef<Attempt | undefined>(undefined);
  const [uncertain, setUncertain] = useState(false);
  const [writeDenied, setWriteDenied] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const [success, setSuccess] = useState('');
  const open = latest.nextActions.includes('edit_preorder');

  const saved = new Map(baseline.items.map((item) => [item.dishId, item]));
  const catalog = new Map(dishes.map((dish) => [dish.id, dish]));
  const identifiers = new Set([
    ...catalog.keys(),
    ...saved.keys(),
    ...Object.keys(quantities),
  ]);
  const rows = [...identifiers].flatMap((id) => {
    const dish = catalog.get(id);
    const snapshot = saved.get(id);
    const quantity = quantities[id] ?? 0;
    if (!dish && !snapshot && !quantity) return [];
    return [
      {
        id,
        dish,
        quantity,
        name: snapshot?.name ?? dish?.name ?? id,
        unitPrice: open
          ? (dish?.price ?? snapshot?.unitPrice)
          : (snapshot?.unitPrice ?? dish?.price),
        available: !menuFailed && dish?.available === true,
      },
    ];
  });
  const selected = rows.filter(({ quantity }) => quantity > 0);
  const total = selected.reduce(
    (amount, row) => amount + row.quantity * (row.unitPrice ?? 0),
    0,
  );
  const editable = open && !writeDenied;
  const newer = latest.version > baseline.version;

  function rebaseDraft() {
    const previous = new Map(
      baseline.items.map((line) => [line.dishId, line.quantity]),
    );
    const refreshed = new Map(
      latest.items.map((line) => [line.dishId, line.quantity]),
    );
    setQuantities((current) =>
      Object.fromEntries(
        [...new Set([...Object.keys(current), ...refreshed.keys()])].map(
          (id) => {
            const draft = current[id] ?? 0;
            return [
              id,
              draft === (previous.get(id) ?? 0)
                ? (refreshed.get(id) ?? 0)
                : draft,
            ];
          },
        ),
      ),
    );
    setBaseline(latest);
    setIssues([]);
    setSuccess('');
  }

  function change(id: string, delta: 1 | -1) {
    setQuantities((current) => ({
      ...current,
      [id]: (current[id] ?? 0) + delta,
    }));
    setIssues([]);
    setSuccess('');
  }

  async function save() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setSuccess('');
    setIssues([]);
    const current = attempt.current ?? {
      key: crypto.randomUUID(),
      total,
      input: {
        expectedVersion: baseline.version,
        items: selected.map(({ id, quantity, unitPrice }) => ({
          dishId: id,
          quantity,
          expectedUnitPrice: unitPrice,
        })),
      },
    };
    attempt.current = current;
    try {
      if (!current.csrfToken) {
        try {
          current.csrfToken = (await bookingApi.session()).csrfToken;
        } catch {
          attempt.current = undefined;
          setIssues(['Chưa thiết lập được phiên khách. Vui lòng thử lại.']);
          return;
        }
      }
      const { reservation } = await bookingApi.savePreorder(
        latest.id,
        current.input,
        current.key,
        current.csrfToken,
      );
      const committed = new Map(
        reservation.items.map((line) => [line.dishId, line.quantity]),
      );
      const applied = Object.entries(transferred.current).map(
        ([id, count]) =>
          [
            id,
            Math.min(
              count,
              Math.max(
                0,
                (committed.get(id) ?? 0) - (saved.get(id)?.quantity ?? 0),
              ),
            ),
          ] as const,
      );
      if (reservation.version <= current.input.expectedVersion + 1) {
        setDraftQuantities((draft) => {
          const remaining = { ...draft };
          for (const [id, count] of applied) {
            const quantity = (remaining[id] ?? 0) - count;
            if (quantity > 0) remaining[id] = quantity;
            else delete remaining[id];
          }
          return remaining;
        });
      }
      transferred.current = {};
      await queryClient.cancelQueries({
        queryKey: guestBookingKey(latest.id),
        exact: true,
      });
      setBaseline(reservation);
      setQuantities(Object.fromEntries(committed));
      queryClient.setQueryData(guestBookingKey(latest.id), reservation);
      attempt.current = undefined;
      setUncertain(false);
      setSuccess(
        reservation.preorderTotal === current.total
          ? 'Đã lưu món đặt trước.'
          : 'Đã lưu món đặt trước. Kiểm tra tổng tiền đã cập nhật.',
      );
    } catch (error) {
      if (
        error instanceof ApiServiceError &&
        [401, 403, 404].includes(error.status)
      ) {
        attempt.current = undefined;
        setUncertain(false);
        setWriteDenied(true);
        setIssues(['Cần kiểm tra lại quyền truy cập và kết quả đặt chỗ.']);
        refreshBooking();
        return;
      }
      if (
        error instanceof ApiServiceError &&
        error.status >= 400 &&
        error.status < 500 &&
        (!uncertain || [409, 422].includes(error.status))
      ) {
        attempt.current = undefined;
        setUncertain(false);
        const details = Object.entries(error.fields ?? {}).map(
          ([path, messages]) => {
            const match = /^items\.(\d+)\./.exec(path);
            const id = match && current.input.items[Number(match[1])]?.dishId;
            const name = id
              ? (saved.get(id)?.name ?? catalog.get(id)?.name ?? id)
              : '';
            return [
              name,
              Array.isArray(messages) ? messages.join(' ') : messages,
            ]
              .filter(Boolean)
              .join(' · ');
          },
        );
        setIssues([error.message, ...details]);
        if (
          error.status === 422 ||
          error.code === 'PRICE_CHANGED' ||
          error.code === 'DISH_UNAVAILABLE'
        )
          refreshMenu();
        refreshBooking();
      } else {
        setUncertain(true);
        setIssues([
          'Chưa nhận được kết quả. Gửi lại cùng yêu cầu để kiểm tra lần lưu.',
        ]);
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <BookingFrame
      title="Chọn món trước"
      description={`Lượt ${latest.id} · ${latest.time} · ${latest.guests} khách.`}
      action={
        <Link className="button secondary" to={resultPath(latest.id)}>
          <ArrowLeft size={17} aria-hidden="true" /> Kết quả đặt chỗ
        </Link>
      }
    >
      <div className="transaction">
        <Panel className="transaction-main stack">
          <div className="row deposit-heading">
            <h2>Thực đơn</h2>
            <a
              className="button secondary preorder-summary-link"
              href="#live-preorder-summary"
            >
              Món đã chọn
            </a>
          </div>
          {menuFailed && (
            <Empty
              title="Chưa tải được thực đơn"
              action={
                <button
                  className="button secondary"
                  type="button"
                  onClick={refreshMenu}
                >
                  Tải lại thực đơn
                </button>
              }
            />
          )}
          {!menuFailed && !rows.length && <Empty title="Chưa có món để chọn" />}
          {rows.map(({ id, dish, name, unitPrice, quantity, available }) => (
            <div className="preorder-row" key={id}>
              {dish ? <DishImage dish={dish} /> : <span />}
              <div>
                <strong>{name}</strong>
                {unitPrice !== undefined && <p>{money(unitPrice)}</p>}
                {!available && (
                  <Badge tone="warning">
                    {dish ? 'Tạm hết' : 'Dừng nhận đặt'}
                  </Badge>
                )}
              </div>
              <div className="quantity">
                <button
                  type="button"
                  aria-label={`Bớt ${name}`}
                  disabled={!editable || busy || uncertain || !quantity}
                  onClick={() => change(id, -1)}
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <output aria-label={`Số lượng ${name}`}>{quantity}</output>
                <button
                  type="button"
                  aria-label={`Thêm ${name}`}
                  disabled={
                    !editable ||
                    busy ||
                    uncertain ||
                    (!available &&
                      quantity >= (saved.get(id)?.quantity ?? 0)) ||
                    quantity >= MAX_DISH_QUANTITY
                  }
                  onClick={() => change(id, 1)}
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </Panel>
        <section
          className="panel guest-summary preorder-summary stack"
          id="live-preorder-summary"
          aria-labelledby="selected-preorder-title"
          tabIndex={-1}
        >
          <h2 id="selected-preorder-title">Món đã chọn</h2>
          {selected.length ? (
            <dl className="fact-list">
              {selected.map(({ id, name, quantity, unitPrice }) => (
                <div key={id}>
                  <dt>
                    {quantity} × {name}
                  </dt>
                  <dd>
                    {unitPrice === undefined
                      ? 'Chưa có giá'
                      : money(unitPrice * quantity)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>Chưa chọn món nào.</p>
          )}
          <div className="summary-total">
            <span>Tạm tính</span>
            <strong>{money(total)}</strong>
          </div>
          {!open && (
            <Notice tone="warning">Lượt đặt đã hết thời gian chọn món.</Notice>
          )}
          {issues.length > 0 && (
            <Notice tone="danger">
              {issues.map((issue, index) => (
                <p key={index}>{issue}</p>
              ))}
            </Notice>
          )}
          {newer && !uncertain && (
            <Notice tone="warning">
              <p>
                Danh sách đã lưu trên phiên bản {latest.version} gồm{' '}
                {latest.items
                  .map((item) => `${item.quantity} × ${item.name}`)
                  .join(', ') || '0 món'}
                .
              </p>
              <button
                type="button"
                className="button secondary"
                disabled={busy || !editable}
                onClick={rebaseDraft}
              >
                Tiếp tục sửa trên phiên bản mới
              </button>
            </Notice>
          )}
          {success && <Notice tone="success">{success}</Notice>}
          {(editable || uncertain) && (
            <button
              type="button"
              className="button"
              disabled={busy || (newer && !uncertain)}
              onClick={() => void save()}
            >
              {busy
                ? 'Đang lưu món…'
                : uncertain
                  ? 'Gửi lại cùng yêu cầu'
                  : 'Lưu món'}
            </button>
          )}
        </section>
      </div>
    </BookingFrame>
  );
}
