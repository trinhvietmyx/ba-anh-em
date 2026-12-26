import { useRef, useState, type FormEvent } from 'react';
import { ApiServiceError } from '../../api/contracts';
import type {
  StaffAccountInput,
  StaffRole,
} from '../../api/staff-accounts-api';
import { STAFF_ROLE_LABELS } from '../../shared/access';
import { Notice } from '../../shared/ui';

export function StaffRoleField({
  role,
  onChange,
  disabled,
}: {
  role: StaffRole;
  onChange: (role: StaffRole) => void;
  disabled: boolean;
}) {
  return (
    <label className="ops-field">
      <span>Vai trò</span>
      <select
        name="role"
        className="input"
        value={role}
        onChange={(event) => onChange(event.currentTarget.value as StaffRole)}
        disabled={disabled}
      >
        {Object.entries(STAFF_ROLE_LABELS).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function EmployeeAccountForm({
  submit,
  label,
  assignRole = false,
}: {
  submit: (input: StaffAccountInput, role: StaffRole) => Promise<void>;
  label: string;
  assignRole?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState<StaffRole>('employee');
  const submitting = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const displayName = String(values.get('displayName') ?? '').trim();
    const username = String(values.get('username') ?? '').trim();
    const password = String(values.get('password') ?? '');
    if (
      !displayName ||
      displayName.length > 80 ||
      !/^[a-z0-9._-]{3,64}$/i.test(username)
    ) {
      setError(
        'Nhập họ tên (tối đa 80 ký tự) và tên tài khoản hợp lệ (chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang).',
      );
      return;
    }
    if ([...password].length < 15 || [...password].length > 128) {
      setError('Mật khẩu cần từ 15 đến 128 ký tự.');
      return;
    }
    if (password !== values.get('confirmation')) {
      setError('Hai mật khẩu chưa khớp.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await submit({ displayName, username, password }, role);
      form.reset();
      setRole('employee');
    } catch (failure) {
      setError(
        failure instanceof ApiServiceError && failure.status < 500
          ? failure.message
          : 'Chưa nhận được kết quả. Vui lòng thử lại.',
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <form
      className="ops-stack"
      method="post"
      aria-busy={busy}
      onSubmit={onSubmit}
    >
      <label className="ops-field">
        <span>Họ và tên</span>
        <input
          name="displayName"
          className="input"
          autoComplete="name"
          maxLength={80}
          required
          disabled={busy}
        />
      </label>
      <label className="ops-field">
        <span>Tên tài khoản</span>
        <input
          name="username"
          className="input"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={64}
          required
          disabled={busy}
        />
        <small>
          3–64 ký tự, gồm chữ không dấu, số và các ký tự ., _, -.
        </small>
      </label>
      {assignRole && (
        <StaffRoleField role={role} onChange={setRole} disabled={busy} />
      )}
      <label className="ops-field">
        <span>Mật khẩu</span>
        <input
          name="password"
          type="password"
          className="input"
          autoComplete="new-password"
          maxLength={256}
          required
          disabled={busy}
        />
        <small>Từ 15 đến 128 ký tự.</small>
      </label>
      <label className="ops-field">
        <span>Nhập lại mật khẩu</span>
        <input
          name="confirmation"
          type="password"
          className="input"
          autoComplete="new-password"
          maxLength={256}
          required
          disabled={busy}
        />
      </label>
      {error && <Notice tone="danger">{error}</Notice>}
      <button type="submit" className="button ops-wide" disabled={busy}>
        {busy ? 'Đang gửi…' : label}
      </button>
    </form>
  );
}
