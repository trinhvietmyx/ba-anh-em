import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { TIMES, type Booking } from '../../shared/model';

export const bookingLabels: Record<Booking['status'], string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  arrived: 'Đã đến',
  completed: 'Đã phục vụ',
  'no-show': 'Không đến',
  cancelled: 'Đã hủy',
};

export function DateField({
  value,
  onChange,
  label = 'Ngày dùng bữa',
  error,
  errorId,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  error?: string;
  errorId?: string;
}) {
  const labelId = useId();
  return (
    <label className="field ops-field">
      <span id={labelId}>{label}</span>
      <input
        className="input"
        type="date"
        value={value}
        aria-labelledby={labelId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <span className="ops-field-error" id={errorId}>
          {error}
        </span>
      )}
    </label>
  );
}

export function TimeField({
  value,
  onChange,
  all,
  options = TIMES,
  allowCustom = false,
}: {
  value: string;
  onChange: (value: string) => void;
  all?: boolean;
  options?: readonly string[];
  allowCustom?: boolean;
}) {
  const [custom, setCustom] = useState(false);
  const customInputId = useId();
  const selectedOptions =
    value && validTime(value) && !options.includes(value)
      ? [...options, value].sort()
      : options;

  function applyTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const time = new FormData(event.currentTarget).get('time');
    if (typeof time !== 'string' || !validTime(time)) return;
    onChange(time);
    setCustom(false);
  }

  return (
    <div className="ops-time-chooser">
      <label className="field ops-field">
        <span>Khung giờ</span>
        <select
          className="input"
          value={custom ? '__custom' : value}
          onChange={(event) => {
            const selected = event.target.value;
            if (selected === '__custom') {
              setCustom(true);
              return;
            }
            setCustom(false);
            onChange(selected);
          }}
        >
          {all && <option value="">Tất cả khung giờ</option>}
          {selectedOptions.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
          {allowCustom && <option value="__custom">Giờ khác…</option>}
        </select>
      </label>
      {custom && (
        <form className="ops-time-custom" onSubmit={applyTime}>
          <label htmlFor={customInputId}>Giờ khác (HH:mm)</label>
          <input
            id={customInputId}
            name="time"
            className="input"
            type="time"
            defaultValue={value}
            required
          />
          <button className="button secondary" type="submit">
            Áp dụng giờ
          </button>
        </form>
      )}
    </div>
  );
}

export function SummaryFields({ fields }: { fields: [string, ReactNode][] }) {
  return (
    <dl className="ops-summary-fields">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000'))
    return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date)
  );
}

export function validTime(time: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}
