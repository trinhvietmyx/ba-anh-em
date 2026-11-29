import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { ApiServiceError } from '../../api/contracts';
import { menuStaffKey, type StaffSession } from '../../api/menu-api';
import {
  operationsApi,
  opsBookingKey,
  tableCatalogKey,
  type DiningArea,
  type DiningTable,
  type DiningTableInput,
} from '../../api/operations-api';
import { OPS_PATHS } from '../../shared/access';
import {
  Badge,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHead,
} from '../../shared/ui';
import {
  liveQuerySettings,
  OperationsReadError,
  permissionError,
} from './live-ops-shared';

type EditorTarget = DiningTable | 'new';

export function TableCatalog() {
  const staff = useOutletContext<StaffSession>();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<EditorTarget>();
  const [saved, setSaved] = useState('');
  const catalog = useQuery({
    ...liveQuerySettings,
    queryKey: tableCatalogKey,
    queryFn: ({ signal }) => operationsApi.tableCatalog(signal),
  });
  const save = useMutation({
    mutationFn: ({
      body,
      table,
    }: {
      body: DiningTableInput;
      table?: DiningTable;
    }) => operationsApi.saveDiningTable(body, staff.csrfToken, table),
    onSuccess: async ({ code }) => {
      setEditing(undefined);
      setSearch('');
      setSaved(code);
      await Promise.all([
        client.invalidateQueries({ queryKey: tableCatalogKey }),
        client.invalidateQueries({ queryKey: opsBookingKey }),
      ]);
    },
    onError: (error) => {
      if (permissionError(error))
        void client.invalidateQueries({ queryKey: menuStaffKey });
    },
  });
  const data = catalog.data;
  const canAdd = data?.areas.some((area) => area.isActive) ?? false;
  const areaNames = new Map(data?.areas.map(({ id, name }) => [id, name]));
  const searchCode = search.trim().toUpperCase();
  const tables = data?.items.filter(({ code }) => code.includes(searchCode));

  function openEditor(target: EditorTarget) {
    save.reset();
    setSaved('');
    setEditing(target);
  }

  function closeEditor() {
    if (!save.isPending) setEditing(undefined);
  }

  return (
    <div className="ops-stack">
      <Link className="ops-inline-link" to={OPS_PATHS.floor}>
        Về sơ đồ bàn
      </Link>
      <PageHead
        title="Danh mục bàn"
        description="Quản lý mã bàn, khu vực, sức chứa và trạng thái nhận đặt."
        action={
          <button
            type="button"
            className="button"
            onClick={() => openEditor('new')}
            disabled={!catalog.isSuccess || !canAdd}
          >
            Thêm bàn
          </button>
        }
      />
      {saved && <Notice tone="success">Đã lưu bàn {saved}.</Notice>}
      {catalog.isPending ? (
        <Loading label="Đang tải danh mục bàn…" />
      ) : catalog.isError ? (
        <OperationsReadError
          error={catalog.error}
          retry={() => void catalog.refetch()}
        />
      ) : (
        <>
          {!canAdd && (
            <Notice tone="warning">
              Cần có khu vực đang hoạt động để thêm bàn.
            </Notice>
          )}
          {data && data.items.length > 0 && (
            <div className="ops-filters">
              <label className="ops-field">
                <span>Tìm theo mã bàn</span>
                <input
                  className="input"
                  type="search"
                  value={search}
                  maxLength={24}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                />
              </label>
            </div>
          )}
          {tables?.length ? (
            <div className="ops-table-panel">
              <table
                className="ops-table ops-responsive-table"
                aria-label="Danh sách bàn"
              >
                <thead>
                  <tr>
                    <th scope="col">Mã bàn</th>
                    <th scope="col">Khu vực</th>
                    <th scope="col">Sức chứa</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {tables.map((table) => (
                    <tr key={table.id}>
                      <th scope="row">{table.code}</th>
                      <td data-label="Khu vực">
                        {areaNames.get(table.areaId) ?? 'Chưa rõ'}
                      </td>
                      <td data-label="Sức chứa">{table.seats} chỗ</td>
                      <td data-label="Trạng thái">
                        <Badge tone={table.isActive ? 'success' : 'neutral'}>
                          {table.isActive
                            ? 'Đang hoạt động'
                            : 'Ngừng hoạt động'}
                        </Badge>
                      </td>
                      <td data-label="Thao tác">
                        <button
                          className="button secondary"
                          type="button"
                          aria-label={`Sửa bàn ${table.code}`}
                          onClick={() => openEditor(table)}
                          disabled={catalog.isFetching}
                        >
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title={searchCode ? 'Không tìm thấy bàn' : 'Chưa có bàn'} />
          )}
        </>
      )}
      {editing && data && (
        <DiningTableEditor
          table={editing === 'new' ? undefined : editing}
          areas={data.areas}
          busy={save.isPending}
          error={save.error}
          onClose={closeEditor}
          onReload={() => {
            closeEditor();
            void catalog.refetch();
          }}
          onSave={(body) =>
            save.mutate({
              body,
              table: editing === 'new' ? undefined : editing,
            })
          }
        />
      )}
    </div>
  );
}

function DiningTableEditor({
  table,
  areas,
  busy,
  error,
  onClose,
  onReload,
  onSave,
}: {
  table?: DiningTable;
  areas: DiningArea[];
  busy: boolean;
  error: Error | null;
  onClose: () => void;
  onReload: () => void;
  onSave: (body: DiningTableInput) => void;
}) {
  const choices = areas.filter(
    ({ id, isActive }) => isActive || id === table?.areaId,
  );
  const versionConflict =
    error instanceof ApiServiceError && error.code === 'VERSION_CONFLICT';
  const message =
    error instanceof ApiServiceError && error.status < 500
      ? error.message
      : 'Chưa xác nhận được kết quả lưu. Kiểm tra danh mục trước khi thử lại.';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || versionConflict) return;
    const values = new FormData(event.currentTarget);
    onSave({
      code: String(values.get('code')).trim().toUpperCase(),
      areaId: String(values.get('areaId')),
      seats: Number(values.get('seats')),
      isActive: values.has('isActive'),
      positionX: table?.positionX ?? null,
      positionY: table?.positionY ?? null,
    });
  }

  return (
    <Modal
      title={table ? `Sửa bàn ${table.code}` : 'Thêm bàn'}
      onClose={onClose}
    >
      <form className="ops-stack" onSubmit={submit} aria-busy={busy}>
        <fieldset className="ops-stack ops-editor-fields" disabled={busy}>
          <label className="ops-field">
            <span>Mã bàn</span>
            <input
              className="input"
              name="code"
              defaultValue={table?.code}
              maxLength={24}
              pattern="[A-Za-z0-9\-]+"
              aria-describedby="table-code-help"
              required
            />
            <small id="table-code-help">
              Dùng chữ không dấu, số hoặc dấu gạch ngang.
            </small>
          </label>
          <label className="ops-field">
            <span>Khu vực</span>
            <select
              className="input"
              name="areaId"
              defaultValue={table?.areaId ?? ''}
              required
            >
              <option value="" disabled>
                Chọn khu vực
              </option>
              {choices.map(({ id, name, isActive }) => (
                <option key={id} value={id}>
                  {name}
                  {isActive ? '' : ' (ngừng hoạt động)'}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span>Sức chứa</span>
            <input
              className="input"
              type="number"
              name="seats"
              min={1}
              max={32767}
              defaultValue={table?.seats}
              required
            />
          </label>
          <label className="ops-check">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={table?.isActive ?? true}
            />
            Đang hoạt động
          </label>
        </fieldset>
        {error && <Notice tone="danger">{message}</Notice>}
        <div className="ops-dialog-actions">
          <button
            className="button secondary"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Hủy
          </button>
          {versionConflict ? (
            <button className="button" type="button" onClick={onReload}>
              Tải lại danh mục
            </button>
          ) : (
            <button className="button" type="submit" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu bàn'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
