import type { components, operations } from '@ba-anh-em/api-contract';
import { createHttpClient } from './http-client';

export type StaffAccountInput =
  operations['registerEmployee']['requestBody']['content']['application/json'];
export type StaffRole = components['schemas']['StaffRole'];
type StaffAccountIssueInput =
  operations['issueStaffAccount']['requestBody']['content']['application/json'];
export type EmployeeAccount =
  operations['issueStaffAccount']['responses'][201]['content']['application/json'];
type AccountList =
  operations['listStaffAccounts']['responses'][200]['content']['application/json'];
export type AccountDecision = 'approve' | 'reject';

const client = createHttpClient();
const path = '/ops/staff-accounts';
export { staffAccountsKey } from './staff-cache';

export const staffAccountsApi = {
  register(body: StaffAccountInput) {
    return client.request<void>('/ops/staff-account-requests', {
      method: 'POST',
      body,
    });
  },
  list(signal: AbortSignal) {
    return client.request<AccountList>(path, { signal });
  },
  issue(input: StaffAccountInput, role: StaffRole, csrf: string) {
    const body: StaffAccountIssueInput = { ...input, role };
    return client.request<EmployeeAccount>(path, {
      method: 'POST',
      body,
      headers: { 'X-CSRF-Token': csrf },
    });
  },
  decide(id: string, decision: AccountDecision, csrf: string) {
    return client.request<void>(
      `${path}/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: { status: decision === 'approve' ? 'active' : 'rejected' },
        headers: { 'X-CSRF-Token': csrf },
      },
    );
  },
  updateRole(id: string, role: StaffRole, csrf: string) {
    return client.request<EmployeeAccount>(
      `${path}/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: { role },
        headers: { 'X-CSRF-Token': csrf },
      },
    );
  },
};
