import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useRestaurant } from '../../app/restaurant-context';
import { MAX_DISH_QUANTITY, money, type Dish } from '../../shared/model';
import { Badge, DishImage, Modal, Notice } from '../../shared/ui';

type DishCardProps = { dish: Dish; showCategory?: boolean } & (
  { link: string; onOpen?: never } | { link?: never; onOpen: () => void }
);

export function DishCard({
  dish,
  link,
  onOpen,
  showCategory = true,
}: DishCardProps) {
  const { draftQuantities, changeDraftQuantity } = useRestaurant();
  const addDisabled = (draftQuantities[dish.id] ?? 0) >= MAX_DISH_QUANTITY;
  const detailsLabel = `Xem ${dish.name}`;
  const content = (
    <>
      <DishImage dish={dish} />
      <div className="dish-body">
        {showCategory && <div className="dish-caption">{dish.category}</div>}
        <h3>{dish.name}</h3>
        <div className="dish-meta">
          <strong>{money(dish.price)}</strong>
          {!dish.available && <Badge tone="warning">Hết món</Badge>}
        </div>
      </div>
    </>
  );

  return (
    <article className="dish-card">
      {onOpen ? (
        <div className="dish-card-link">
          {content}
          <button
            type="button"
            className="dish-card-open"
            aria-label={detailsLabel}
            aria-haspopup="dialog"
            onClick={onOpen}
          />
        </div>
      ) : (
        <Link to={link} className="dish-card-link" aria-label={detailsLabel}>
          {content}
        </Link>
      )}
      {dish.available && (
        <button
          type="button"
          className="icon-button dish-add"
          aria-label={`Thêm ${dish.name}`}
          title={
            addDisabled ? `Tối đa ${MAX_DISH_QUANTITY} phần mỗi món` : undefined
          }
          disabled={addDisabled}
          onClick={() => changeDraftQuantity(dish.id, 1)}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      )}
    </article>
  );
}

export function DishDetails({
  dish,
  close,
  action,
}: {
  dish: Dish;
  close: () => void;
  action?: React.ReactNode;
}) {
  return (
    <Modal className="dish-detail-dialog" title={dish.name} onClose={close}>
      <DishImage dish={dish} className="dish-detail-image" />
      <div className="dish-detail-meta row">
        <strong>{money(dish.price)}</strong>
        <Badge tone={dish.available ? 'success' : 'warning'}>
          {dish.available ? 'Có thể đặt trước' : 'Tạm hết'}
        </Badge>
      </div>
      {dish.description && <p>{dish.description}</p>}
      {action}
    </Modal>
  );
}

export function MenuRefreshNotice({ retry }: { retry: () => void }) {
  return (
    <Notice tone="warning">
      <p>Chưa cập nhật được thực đơn. Đang hiển thị thực đơn tải lần trước.</p>
      <button type="button" className="button secondary" onClick={retry}>
        Thử lại
      </button>
    </Notice>
  );
}
