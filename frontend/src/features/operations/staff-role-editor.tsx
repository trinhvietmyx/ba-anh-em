import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiServiceError } from '../../api/contracts';
import { menuStaffKey } from '../../api/menu-api';
import {
  staffAccountsApi,
  type EmployeeAccount,
} from '../../api/staff-accounts-api';
import { STAFF_ROLE_LABELS } from '../../shared/access';
import { Modal, Notice } from '../../shared/ui';
import { permissionError } from './live-ops-shared';
import { StaffRoleField } from './staff-account-form';

export function StaffRoleEditor({
  account,
  csrf,
  close,
  onSaved,
}: {
  account: EmployeeAccount;
  csrf: string;
  close: () => void;
  onSaved: (account: EmployeeAccount) => Promise<void>;
}) {
  const client = useQueryClient();
  const [role, setRole] = useState(account.role);
  const change = useMutation({
    mutationFn: () => staffAccountsApi.updateRole(account.id, role, csrf),
    onSuccess: onSaved,
    onError: (error) => {
      if (permissionError(error))
        void client.invalidateQueries({ queryKey: menuStaffKey });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!change.isPending && role !== account.role) change.mutate();
  }

  return (
    <Modal
      title="Đổi vai trò"
      onClose={() => {
        if (!change.isPending) close();
      }}
    >
      <form
        className="ops-stack"
        onSubmit={submit}
        aria-busy={change.isPending}
      >
        <p>
          <strong>{account.displayName}</strong> ({account.username}) đang có
          vai trò {STAFF_ROLE_LABELS[account.role]}.
        </p>
        <StaffRoleField
          role={role}
          disabled={change.isPending}
          onChange={(nextRole) => {
            setRole(nextRole);
            change.reset();
          }}
        />
        {role === 'admin' && role !== account.role && (
          <Notice tone="warning">
            Quản trị viên có quyền cấp tài khoản và đổi vai trò nhân viên.
          </Notice>
        )}
        {change.isError && (
          <Notice tone="danger">
            {change.error instanceof ApiServiceError &&
            change.error.status < 500
              ? change.error.message
              : 'Chưa xác nhận được vai trò mới. Tải lại trang để kiểm tra.'}
          </Notice>
        )}
        <div className="ops-dialog-actions">
          <button
            type="button"
            className="button secondary"
            onClick={close}
            disabled={change.isPending}
          >
            Hủy
          </button>
          <button
            className="button"
            type="submit"
            disabled={change.isPending || role === account.role}
          >
            {change.isPending ? 'Đang lưu…' : 'Lưu vai trò'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
