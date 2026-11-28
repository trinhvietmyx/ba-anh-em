import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  Download,
  Minus,
  Plus,
  ReceiptText,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useRestaurant } from '../../app/restaurant-context';
import { menuUsesApi } from '../../api/menu-api';
import {
  bookingOpen,
  MAX_DISH_QUANTITY,
  money,
  type Dish,
} from '../../shared/model';
import { Badge, Modal } from '../../shared/ui';
import './temporary-bill.css';

const priceNote = menuUsesApi
  ? 'Giá tạm tính theo thực đơn.'
  : 'Giá mẫu, dùng để tham khảo.';

export function TemporaryBill() {
  const { dishes, draftQuantities } = useRestaurant();
  const { pathname } = useLocation();
  const items = dishes.flatMap((dish) => {
    const quantity = draftQuantities[dish.id];
    return quantity ? [{ dish, quantity, amount: dish.price * quantity }] : [];
  });
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = items.reduce((sum, { amount }) => sum + amount, 0);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousCount = useRef(count);

  useLayoutEffect(() => {
    const lastCount = previousCount.current;
    previousCount.current = count;
    if (
      count <= lastCount ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const motion = trigger.current?.animate(
      [{ transform: 'scale(0.94)' }, { transform: 'scale(1)' }],
      { duration: 180, easing: 'ease-out' },
    );
    return () => motion?.cancel();
  }, [count]);

  return (
    <>
      <span className="catalog-bill-status" role="status">
        {count
          ? `${count} phần, tạm tính ${money(total)}`
          : 'Chưa chọn món nào.'}
      </span>
      <BillControl
        key={pathname}
        items={items}
        count={count}
        total={total}
        trigger={trigger}
      />
    </>
  );
}

function BillControl({
  items,
  count,
  total,
  trigger,
}: {
  items: { dish: Dish; quantity: number; amount: number }[];
  count: number;
  total: number;
  trigger: RefObject<HTMLButtonElement | null>;
}) {
  const { activeBooking, changeDraftQuantity, scenario, setDraftQuantities } =
    useRestaurant();
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const totalRegion = useRef<HTMLDivElement>(null);
  const emptyMessage = useRef<HTMLParagraphElement>(null);
  const keepItems = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  const canContinue = activeBooking && bookingOpen(activeBooking);
  const hasItems = count > 0;

  useEffect(() => {
    if (confirmClear) keepItems.current?.focus();
  }, [confirmClear]);

  useEffect(() => {
    if (open && !hasItems) emptyMessage.current?.focus({ preventScroll: true });
  }, [open, hasItems]);

  function close() {
    setConfirmClear(false);
    setOpen(false);
  }

  function removeItem(id: string) {
    if (items.length > 1) totalRegion.current?.focus({ preventScroll: true });
    setDraftQuantities((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function clearItems() {
    setConfirmClear(false);
    setDraftQuantities({});
  }

  function cancelClear() {
    setConfirmClear(false);
    requestAnimationFrame(() => clearButton.current?.focus());
  }

  const download =
    open && hasItems
      ? [
          'Nhà hàng Ba Anh Em',
          'Hóa đơn tạm tính',
          priceNote,
          '',
          ...items.map(
            ({ dish, quantity, amount }) =>
              `${dish.name} · ${quantity} × ${money(dish.price)} = ${money(amount)}`,
          ),
          '',
          `Tổng tiền món: ${money(total)}`,
        ].join('\r\n')
      : '';

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="icon-button header-cart"
        aria-haspopup="dialog"
        aria-label={
          hasItems
            ? `Giỏ hàng, ${count} phần, tạm tính ${money(total)}`
            : 'Giỏ hàng, chưa có món'
        }
        title="Giỏ hàng"
        onClick={() => setOpen(true)}
      >
        <ShoppingCart size={20} aria-hidden="true" />
        {hasItems && (
          <span className="header-cart-count" aria-hidden="true">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
      {open && (
        <Modal
          className={`temporary-bill-dialog${hasItems ? '' : ' bill-is-empty'}`}
          onClose={close}
          title={
            <>
              <ReceiptText size={23} aria-hidden="true" /> Hóa đơn tạm tính
            </>
          }
          headerAction={
            download && (
              <a
                className="bill-download"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent('\uFEFF' + download)}`}
                download="hoa-don-tam-tinh-ba-anh-em.txt"
                aria-label="Lưu về máy"
                title="Lưu về máy"
              >
                <Download size={17} aria-hidden="true" />
                <span>Lưu về máy</span>
              </a>
            )
          }
        >
          {hasItems ? (
            <>
              <div className="bill-totals" ref={totalRegion} tabIndex={-1}>
                <div className="summary-total">
                  <h3>Tổng tiền món</h3>
                  <strong aria-live="polite">{money(total)}</strong>
                </div>
                <p>{priceNote}</p>
              </div>
              <div className="bill-scroll">
                <ul className="catalog-bill-items">
                  {items.map(({ dish, quantity, amount }) => {
                    const available =
                      dish.available && dish.published && scenario !== 'empty';
                    return (
                      <li className="catalog-bill-item" key={dish.id}>
                        <div className="bill-dish">
                          <strong>{dish.name}</strong>
                          <p>{money(dish.price)} / phần</p>
                          {!available && (
                            <Badge tone="warning">Tạm ngừng nhận đặt</Badge>
                          )}
                        </div>
                        <div className="quantity bill-quantity">
                          <button
                            type="button"
                            aria-label={`Bớt ${dish.name}`}
                            onClick={() => {
                              if (quantity === 1 && count > 1)
                                totalRegion.current?.focus({
                                  preventScroll: true,
                                });
                              changeDraftQuantity(dish.id, -1);
                            }}
                          >
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <output aria-label={`Số lượng ${dish.name}`}>
                            {quantity}
                          </output>
                          <button
                            type="button"
                            aria-label={`Thêm ${dish.name}`}
                            disabled={
                              !available || quantity >= MAX_DISH_QUANTITY
                            }
                            onClick={() => changeDraftQuantity(dish.id, 1)}
                          >
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </div>
                        <strong className="bill-line-amount">
                          {money(amount)}
                        </strong>
                        <button
                          type="button"
                          className="icon-button bill-remove"
                          aria-label={`Xóa ${dish.name}`}
                          onClick={() => removeItem(dish.id)}
                        >
                          <X size={17} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <footer className="bill-footer">
                {confirmClear ? (
                  <div
                    className="bill-clear-prompt"
                    role="group"
                    aria-label="Xóa tất cả món đã chọn?"
                  >
                    <p>Xóa tất cả món đã chọn?</p>
                    <div>
                      <button
                        ref={keepItems}
                        className="button secondary"
                        type="button"
                        onClick={cancelClear}
                      >
                        Giữ món
                      </button>
                      <button
                        className="button danger"
                        type="button"
                        onClick={clearItems}
                      >
                        Xóa hết
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      ref={clearButton}
                      type="button"
                      className="button tertiary bill-clear"
                      onClick={() => setConfirmClear(true)}
                    >
                      <Trash2 size={17} aria-hidden="true" /> Xóa hết
                    </button>
                    <Link
                      className="button"
                      to={canContinue ? '/dat-ban/chon-mon' : '/dat-ban'}
                      state={canContinue ? undefined : { reviewPreorder: true }}
                      onClick={close}
                    >
                      {canContinue
                        ? 'Tiếp tục chọn món'
                        : 'Đặt bàn với các món này'}
                    </Link>
                  </>
                )}
              </footer>
            </>
          ) : (
            <div className="empty">
              <p ref={emptyMessage} tabIndex={-1}>
                Giỏ hàng chưa có món.
              </p>
              <Link className="button" to="/thuc-don" onClick={close}>
                Xem thực đơn
              </Link>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
