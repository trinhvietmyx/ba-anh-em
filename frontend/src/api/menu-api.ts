import type { operations } from '@ba-anh-em/api-contract';
import type { Dish } from '../shared/model';
import { usesDemoTransport } from './data-source';
import { createHttpClient } from './http-client';

type StaffLoginInput =
  operations['loginStaffWithPassword']['requestBody']['content']['application/json'] & {
    role: StaffSession['displayRole'];
  };
type StaffLoginResult =
  operations['loginStaffWithPassword']['responses'][200]['content']['application/json'];

type PublicMenu =
  operations['listPublishedMenu']['responses'][200]['content']['application/json'];
type AdminMenu =
  operations['listOpsMenu']['responses'][200]['content']['application/json'];
type SavedMenuItem =
  operations['createOpsMenuItem']['responses'][201]['content']['application/json'];
type StaffSessionResponse =
  operations['getStaffSession']['responses'][200]['content']['application/json'];
export type StaffSession = Omit<StaffSessionResponse, 'permissions'> & {
  permissions: string[];
  role?: 'employee' | 'kitchen' | 'manager' | 'admin';
};
export type MenuDraft =
  operations['createOpsMenuItem']['requestBody']['content']['application/json'];

export interface EditableMenuItem {
  dish: Dish;
  version: number;
}

const api = createHttpClient();
export { menuUsesApi } from './data-source';
export const publishedMenuKey = ['restaurant', 'published-menu'] as const;
export { menuStaffKey, opsMenuKey } from './staff-cache';

function toDish(dish: SavedMenuItem['dish']): Dish {
  return { ...dish, image: dish.image ?? undefined };
}

export const menuApi = {
  async listPublished(signal?: AbortSignal) {
    const result = await api.request<PublicMenu>('/menu-items', { signal });
    return result.items.map(toDish);
  },
  async listForStaff(signal?: AbortSignal): Promise<EditableMenuItem[]> {
    const result = await api.request<AdminMenu>('/ops/menu-items', { signal });
    return result.items.map(({ dish, version }) => ({
      dish: toDish(dish),
      version,
    }));
  },
  session(signal?: AbortSignal) {
    return api.request<StaffSession>('/ops/sessions/current', { signal });
  },
  login({ username, password, returnTo, role }: StaffLoginInput) {
    const body = { username, password, returnTo };
    return api.request<StaffLoginResult>('/ops/sessions', {
      method: 'POST',
      body: usesDemoTransport ? { ...body, role } : body,
    });
  },
  async save(
    item: MenuDraft,
    requestKey: string,
    csrfToken: string,
    target?: { id: string; version: number },
  ) {
    const path = '/ops/menu-items';
    const response = await api.request<SavedMenuItem>(
      target ? `${path}/${encodeURIComponent(target.id)}` : path,
      {
        method: target ? 'PATCH' : 'POST',
        headers: { 'Idempotency-Key': requestKey, 'X-CSRF-Token': csrfToken },
        body: target ? { item, expectedVersion: target.version } : item,
      },
    );
    return toDish(response.dish);
  },
  logout(csrfToken: string) {
    return api.request<void>('/ops/sessions/current', {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
  },
};
