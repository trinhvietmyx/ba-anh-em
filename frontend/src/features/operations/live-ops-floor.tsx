import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { Grid2X2, List, Sofa } from 'lucide-react';
import type { StaffSession } from '../../api/menu-api';
import {
  operationsApi,
  opsBookingKey,
  type AllocationInput,
  type OpsFloorplan,
  type OpsFloorReservation,
} from '../../api/operations-api';
import { OPS_PATHS } from '../../shared/access';
import { displayDate, todayAtVenue } from '../../shared/model';
import {
  Empty,
  Loading,
  Notice,
  PageHead,
  Panel,
  Status,
} from '../../shared/ui';
import {
  DateField,
  SummaryFields,
  TimeField,
  validDate,
  validTime,
} from './operations-fields';
import {
  liveQuerySettings,
  liveTimes,
  OperationsReadError,
  OperationsRefreshError,
  tableReference,
  transientReadError,
  useOpsWrite,
} from './live-ops-shared';

const tableStates = {
  available: { tone: 'free', label: 'Còn trống' },
  held: { tone: 'held', label: 'Đã giữ' },
  booked: { tone: 'busy', label: 'Đã đặt' },
  occupied: { tone: 'busy', label: 'Đang phục vụ' },
} as const;

export function LiveOpsFloor() {
  const [params, setParams] = useSearchParams();
  const staff = useOutletContext<StaffSession>();
  const dateParam = params.get('date') ?? todayAtVenue();
  const date = validDate(dateParam) ? dateParam : '';
  const timeParam = params.get('time') ?? '18:00';
  const time = validTime(timeParam) ? timeParam : '18:00';
  const area = (params.get('area') ?? '').slice(0, 64);
  const id = params.get('id') ?? '';
  const [view, setView] = useState<'map' | 'list'>(() =>
    window.matchMedia('(min-width: 1280px)').matches ? 'map' : 'list',
  );
  const query = useQuery({
    ...liveQuerySettings,
    queryKey: [...opsBookingKey, 'floor', date, time],
    enabled: Boolean(date),
    queryFn: ({ signal }) => operationsApi.floor({ date, time }, signal),
    refetchInterval: 30_000,
  });
  const booking = query.data?.reservations.find((entry) => entry.id === id);
  const candidates = query.data?.reservations ?? [];
  const shift = (day: string, hour: string) =>
    setParams(
      { date: day, time: hour, ...(area && { area }) },
      { replace: true },
    );
  function filter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  return (
    <div className="ops-stack">
      <PageHead
        title="Sơ đồ bàn"
        description="Chọn ngày và giờ để xem bàn trống hoặc phân bàn."
        action={
          staff.permissions.includes('menu.write') && (
            <Link className="button secondary" to={OPS_PATHS.tableCatalog}>
              Danh mục bàn
            </Link>
          )
        }
      />
      <div className="ops-filters" role="group" aria-label="Bộ lọc sơ đồ bàn">
        <DateField value={date} onChange={(value) => shift(value, time)} />
        <TimeField
          value={time}
          onChange={(value) => shift(date, value)}
          options={liveTimes}
          allowCustom
        />
        <label className="field ops-field">
          <span>Khu vực</span>
          <select
            className="input"
            value={area}
            onChange={(event) => filter('area', event.target.value)}
          >
            <option value="">Tất cả khu vực</option>
            {query.data?.areas.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {candidates.length > 0 && (
          <label className="field ops-field">
            <span>Lượt đặt</span>
            <select
              className="input"
              value={booking?.id ?? ''}
              onChange={(event) => filter('id', event.target.value)}
            >
              <option value="">Chọn lượt đặt</option>
              {candidates.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.code ?? entry.id} · {entry.guests} khách
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!date ? (
        <Empty title="Chọn ngày để xem bàn" />
      ) : query.isPending ? (
        <Loading label="Đang tải sơ đồ bàn…" />
      ) : !query.data || (query.isError && !transientReadError(query.error)) ? (
        <OperationsReadError
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.isError && (
            <OperationsRefreshError retry={() => void query.refetch()} />
          )}
          {id && !booking && (
            <Notice tone="warning">
              Lượt đã chọn không còn trong khung phân bàn này.
            </Notice>
          )}
          <FloorBoard
            key={`${date}:${time}:${id}`}
            data={query.data}
            booking={booking}
            target={id}
            refreshFailed={query.isError}
            area={area}
            view={view}
            onView={setView}
            staff={staff}
          />
        </>
      )}
    </div>
  );
}

function FloorBoard({
  data,
  booking,
  target,
  refreshFailed,
  area,
  view,
  onView,
  staff,
}: {
  data: OpsFloorplan;
  booking?: OpsFloorReservation;
  target: string;
  refreshFailed: boolean;
  area: string;
  view: 'map' | 'list';
  onView: (view: 'map' | 'list') => void;
  staff: StaffSession;
}) {
  const [draft, setDraft] = useState<{
    codes: string[];
    version: number;
  } | null>(null);
  const [inspected, setInspected] = useState('');
  const [saved, setSaved] = useState('');
  const write = useOpsWrite((input: AllocationInput, key) =>
    operationsApi.allocate(target, input, key, staff.csrfToken),
  );
  const mayAllocate = staff.permissions.includes('floorplan.allocate');
  const available = data.areas.filter(({ code }) => !area || code === area);
  const inspectedTable = data.tables.find(({ code }) => code === inspected);
  const assignedCodes = booking?.tables.map(({ code }) => code) ?? [];
  const selectedCodes = draft?.codes ?? assignedCodes;
  const selectedSeats = data.tables.reduce(
    (total, table) =>
      selectedCodes.includes(table.code) ? total + table.seats : total,
    0,
  );
  const insufficient = Boolean(booking && selectedSeats < booking.guests);
  const stale = draft && draft.version !== booking?.version && !write.uncertain;
  const reservationCodes = new Map(
    data.reservations.map(({ id, code }) => [id, code ?? id]),
  );

  function select(code: string) {
    if (write.busy || write.uncertain) return;
    setInspected(code);
    if (!booking || !mayAllocate || refreshFailed) return;
    const table = data.tables.find((entry) => entry.code === code);
    if (
      !table ||
      (!booking.allowsMultipleTables && table.seats < booking.guests) ||
      (table.reservationId && table.reservationId !== booking.id)
    )
      return;
    setSaved('');
    write.resetError();
    const current = stale ? assignedCodes : selectedCodes;
    let codes = [code];
    if (booking.allowsMultipleTables) {
      codes = current.includes(code)
        ? current.filter((selected) => selected !== code)
        : [...current, code];
      if (codes.length > 100) return;
    }
    const unchanged =
      codes.length === assignedCodes.length &&
      codes.every((selected) => assignedCodes.includes(selected));
    setDraft(unchanged ? null : { codes, version: booking.version });
  }
  async function save() {
    if (
      !target ||
      !draft ||
      stale ||
      ((!booking || refreshFailed || insufficient) && !write.uncertain)
    )
      return;
    const result = await write.run({
      tableCodes: draft.codes,
      expectedVersion: draft.version,
    });
    if (result) {
      setDraft(null);
      setSaved(
        result.tables.length === draft.codes.length &&
          result.tables.every(({ code }) => draft.codes.includes(code))
          ? `Đã lưu ${tableReference(result)} cho ${result.code ?? result.id}.`
          : `Đã kiểm tra lần lưu. Bố trí hiện tại của lượt là ${tableReference(result)}.`,
      );
    }
  }
  return (
    <div className="ops-floor-grid">
      <Panel className="ops-floor-board">
        <div className="ops-panel-heading ops-floor-title">
          <div>
            <h2>Bàn trong khung {data.time}</h2>
            <p className="ops-muted">{displayDate(data.date)}</p>
          </div>
          <div
            className="ops-view-switch"
            role="group"
            aria-label="Cách xem bàn"
          >
            <button
              type="button"
              aria-pressed={view === 'map'}
              onClick={() => onView('map')}
            >
              <Grid2X2 size={17} aria-hidden="true" /> Sơ đồ
            </button>
            <button
              type="button"
              aria-pressed={view === 'list'}
              onClick={() => onView('list')}
            >
              <List size={17} aria-hidden="true" /> Danh sách
            </button>
          </div>
        </div>
        <ul className="ops-floor-legend" aria-label="Trạng thái bàn">
          <li data-tone="free">Còn trống</li>
          <li data-tone="held">Đã giữ</li>
          <li data-tone="busy">Đã đặt</li>
          <li data-tone="current">Bàn đã phân</li>
        </ul>
        {!data.tables.some((table) => !area || table.areaCode === area) && (
          <Empty title="Chưa có dữ liệu bàn" />
        )}
        {available.map((zone) => {
          const tables = data.tables.filter(
            ({ areaCode }) => areaCode === zone.code,
          );
          if (!tables.length) return null;
          return (
            <section className="ops-floor-zone" key={zone.code}>
              <h3>{zone.name}</h3>
              <div className={`ops-floor-tables ops-floor-${view}`}>
                {tables.map((table) => {
                  const assigned = Boolean(
                    booking && table.reservationId === booking.id,
                  );
                  const state = assigned
                    ? { tone: 'current', label: 'Bàn đã phân' }
                    : tableStates[table.state];
                  return (
                    <button
                      type="button"
                      className="ops-floor-table"
                      key={table.code}
                      data-tone={state.tone}
                      aria-pressed={
                        mayAllocate && booking
                          ? selectedCodes.includes(table.code)
                          : inspected === table.code
                      }
                      onClick={() => select(table.code)}
                    >
                      <span className="ops-floor-table-code">
                        <Sofa size={18} aria-hidden="true" />{' '}
                        <strong>{table.code}</strong>
                      </span>
                      <span>{table.seats} chỗ</span>
                      <span className="ops-floor-table-state">
                        {state.label}
                        {table.reservationId && !assigned && (
                          <small>
                            {reservationCodes.get(table.reservationId) ??
                              table.reservationId}
                          </small>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </Panel>
      <Panel className="ops-detail-panel ops-floor-editor">
        <h2>Phân bàn</h2>
        {saved && <Notice tone="success">{saved}</Notice>}
        {write.error && <Notice tone="danger">{write.error}</Notice>}
        {booking ? (
          <>
            <SummaryFields
              fields={[
                [
                  'Mã lượt',
                  staff.permissions.includes('reservations.read') ? (
                    <Link
                      className="ops-inline-link"
                      to={`${OPS_PATHS.bookings}/${encodeURIComponent(booking.id)}`}
                    >
                      {booking.code ?? booking.id}
                    </Link>
                  ) : (
                    (booking.code ?? booking.id)
                  ),
                ],
                ['Số khách', `${booking.guests} khách`],
                ['Đặt chỗ', <Status kind="booking" value={booking.status} />],
                ['Bàn đã phân', tableReference(booking)],
                ['Bàn đang chọn', selectedCodes.join(', ') || 'Chưa chọn bàn'],
                ...(booking.allowsMultipleTables
                  ? [
                      [
                        'Sức chứa phương án',
                        `${selectedSeats} chỗ / ${booking.guests} khách`,
                        ] as [string, string],
                    ]
                  : []),
              ]}
            />
            {stale && (
              <Notice tone="warning">
                Lượt đặt đã thay đổi. Chọn lại bàn trước khi lưu.
              </Notice>
            )}
            {draft && insufficient && (
              <Notice tone="warning">
                Chọn thêm bàn để đủ chỗ cho lượt này.
              </Notice>
            )}
            {inspectedTable &&
              ((!booking.allowsMultipleTables &&
                inspectedTable.seats < booking.guests) ||
                (inspectedTable.reservationId &&
                  inspectedTable.reservationId !== booking.id)) && (
                <p className="ops-muted">
                  {inspectedTable.code} · {inspectedTable.seats} chỗ ·{' '}
                  {tableStates[inspectedTable.state].label}
                </p>
              )}
            {mayAllocate ? (
              <div className="ops-dialog-actions">
                {draft && (
                  <button
                    type="button"
                    className="button tertiary"
                    disabled={write.busy || write.uncertain}
                    onClick={() => {
                      setDraft(null);
                      write.resetError();
                    }}
                  >
                    Bỏ thay đổi
                  </button>
                )}
                <button
                  type="button"
                  className="button"
                  disabled={
                    !draft ||
                    write.busy ||
                    Boolean(stale) ||
                    ((refreshFailed || insufficient) && !write.uncertain)
                  }
                  onClick={() => void save()}
                >
                  {write.uncertain ? 'Gửi lại cùng yêu cầu' : 'Lưu phương án'}
                </button>
              </div>
            ) : (
              <p className="ops-muted">Phiên này có quyền xem sơ đồ.</p>
            )}
          </>
        ) : (
          <>
            {write.uncertain && (
              <button
                className="button"
                type="button"
                disabled={write.busy}
                onClick={() => void save()}
              >
                Gửi lại cùng yêu cầu
              </button>
            )}
            <p className="ops-muted">
              {data.reservations.length
                ? 'Chọn lượt đặt để xem phương án.'
                : 'Khung này chưa có lượt cần phân bàn.'}
            </p>
            {inspectedTable && (
              <SummaryFields
                fields={[
                  ['Bàn đang xem', inspectedTable.code],
                  ['Sức chứa', `${inspectedTable.seats} chỗ`],
                  ['Tình trạng', tableStates[inspectedTable.state].label],
                ]}
              />
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
