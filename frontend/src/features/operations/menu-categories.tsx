import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import {
  menuApi,
  opsMenuKey,
  publishedMenuKey,
  type MenuCategory,
  type MenuCategoryInput,
  type StaffSession,
} from '../../api/menu-api';
import { OPS_PATHS } from '../../shared/access';
import {
  Badge,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
} from '../../shared/ui';
import { liveQuerySettings, OperationsReadError } from './live-ops-shared';

type EditorTarget = MenuCategory | 'new';

export function MenuCategories() {
  const staff = useOutletContext<StaffSession>();
  const client = useQueryClient();
  const canWrite = staff.permissions.includes('menu.write');
  const [editing, setEditing] = useState<EditorTarget | null>(null);
  const [saved, setSaved] = useState('');
  const list = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsMenuKey, 'categories'],
    queryFn: ({ signal }) => menuApi.listCategories(signal),
  });
  const save = useMutation({
    mutationFn: ({ body, id }: { body: MenuCategoryInput; id?: string }) =>
      menuApi.saveCategory(body, staff.csrfToken, id),
    onSuccess: async (category) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: opsMenuKey }),
        client.invalidateQueries({ queryKey: publishedMenuKey }),
      ]);
      setEditing(null);
      setSaved(category.name);
    },
  });

  function edit(target: EditorTarget) {
    save.reset();
    setSaved('');
    setEditing(target);
  }

  return (
    <div className="ops-stack">
      <Link to={OPS_PATHS.menu} className="ops-inline-link">
        Về quản trị thực đơn
      </Link>
      <PageHead
        title="Danh mục món"
        description="Sắp xếp các nhóm món trong thực đơn khách hàng."
        action={
          canWrite && (
            <button
              className="button"
              type="button"
              onClick={() => edit('new')}
              disabled={list.isPending || list.isError}
            >
              Thêm danh mục
            </button>
          )
        }
      />
      {saved && <Notice tone="success">Đã lưu danh mục {saved}.</Notice>}
      {list.isPending ? (
        <Loading label="Đang tải danh mục…" />
      ) : list.isError ? (
        <OperationsReadError
          error={list.error}
          retry={() => void list.refetch()}
        />
      ) : list.data.length ? (
        <div className="ops-table-panel">
          <table
            className="ops-table ops-responsive-table"
            aria-label="Danh sách danh mục"
          >
            <thead>
              <tr>
                <th scope="col">Danh mục</th>
                <th scope="col">Thứ tự</th>
                <th scope="col">Hiển thị</th>
                {canWrite && <th scope="col">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {list.data.map((category) => (
                <tr key={category.id}>
                  <th scope="row">
                    {category.name}
                    <small>{category.slug}</small>
                  </th>
                  <td data-label="Thứ tự">{category.sortOrder}</td>
                  <td data-label="Hiển thị">
                    <Badge tone={category.isActive ? 'success' : 'neutral'}>
                      {category.isActive ? 'Đang hiện' : 'Đang ẩn'}
                    </Badge>
                  </td>
                  {canWrite && (
                    <td data-label="Thao tác">
                      <button
                        className="button secondary"
                        type="button"
                        onClick={() => edit(category)}
                        aria-label={'Sửa ' + category.name}
                      >
                        Sửa
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Chưa có danh mục món" />
      )}
      {canWrite && editing && (
        <CategoryEditor
          category={editing === 'new' ? undefined : editing}
          pending={save.isPending}
          error={save.error}
          close={() => {
            if (!save.isPending) setEditing(null);
          }}
          onSave={(body) =>
            save.mutate({
              body,
              id: editing === 'new' ? undefined : editing.id,
            })
          }
        />
      )}
    </div>
  );
}

function CategoryEditor({
  category,
  pending,
  error,
  close,
  onSave,
}: {
  category?: MenuCategory;
  pending: boolean;
  error: unknown;
  close: () => void;
  onSave: (body: MenuCategoryInput) => void;
}) {
  const [invalidName, setInvalidName] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    if (!name) {
      setInvalidName(true);
      return;
    }
    onSave({
      name,
      slug: String(fields.get('slug')),
      sortOrder: Number(fields.get('sortOrder')),
      isActive: fields.has('isActive'),
    });
  }
  return (
    <Modal title={category ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={close}>
      <form className="stack" onSubmit={submit}>
        <fieldset className="stack" disabled={pending}>
          <label className="field">
            <span>Tên danh mục</span>
            <input
              className="input"
              name="name"
              defaultValue={category?.name}
              maxLength={120}
              required
              aria-invalid={invalidName || undefined}
              onChange={() => setInvalidName(false)}
            />
          </label>
          {invalidName && <Notice tone="danger">Nhập tên danh mục.</Notice>}
          <label className="field">
            <span>Mã danh mục</span>
            <input
              className="input"
              name="slug"
              defaultValue={category?.slug}
              maxLength={80}
              pattern="[a-z0-9\-]+"
              aria-describedby="category-code-help"
              required
            />
            <small id="category-code-help">
              Dùng chữ thường không dấu, số hoặc dấu gạch ngang.
            </small>
          </label>
          <label className="field">
            <span>Thứ tự hiển thị</span>
            <input
              className="input"
              type="number"
              name="sortOrder"
              min={0}
              max={32767}
              defaultValue={category?.sortOrder ?? 0}
              required
            />
          </label>
          <label className="row">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={category?.isActive ?? true}
            />
            Hiển thị trên thực đơn
          </label>
        </fieldset>
        {category && (
          <p>
            Ẩn danh mục sẽ ẩn các món trong nhóm và tạm dừng nhận đặt trước cho
            nhóm đó.
          </p>
        )}
        {error instanceof ApiServiceError && (
          <Notice tone="danger">{error.message}</Notice>
        )}
        {error && !(error instanceof ApiServiceError) ? (
          <Notice tone="danger">
            Chưa lưu được danh mục. Vui lòng thử lại.
          </Notice>
        ) : null}
        <div className="row">
          <button className="button" type="submit" disabled={pending}>
            {pending ? 'Đang lưu…' : 'Lưu danh mục'}
          </button>
          <button
            className="button tertiary"
            type="button"
            onClick={close}
            disabled={pending}
          >
            Đóng
          </button>
        </div>
      </form>
    </Modal>
  );
}
