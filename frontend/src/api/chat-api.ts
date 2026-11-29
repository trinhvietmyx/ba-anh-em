import type { operations } from '@ba-anh-em/api-contract';
import { createHttpClient } from './http-client';

type Chat = operations['replyToChatMessage'];
type Message = Chat['requestBody']['content']['application/json'];
type Reply = Chat['responses'][200]['content']['application/json'] & {
  toolCalls?: ('search_menu' | 'check_availability' | 'prepare_booking')[];
};
export type ChatMenuContext = NonNullable<Reply['menuContext']>;
const api = createHttpClient();

export function sendChatMessage(body: Message, csrfToken: string) {
  return api.request<Reply>('/chat/messages', {
    method: 'POST',
    body,
    headers: { 'X-CSRF-Token': csrfToken },
    timeoutMs: 18_000,
  });
}
