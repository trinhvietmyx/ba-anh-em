import {
  ApiServiceError,
  type ApiClient,
  type ApiFieldErrors,
  type HttpRequestOptions,
} from './contracts.ts';
import { fetchFromSource } from './data-source.ts';

const DEFAULT_ERROR_MESSAGE = 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
const INVALID_RESPONSE_MESSAGE = 'Máy chủ trả về dữ liệu không hợp lệ.';
const DEFAULT_TIMEOUT_MS = 12_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanValidationMessage(message: string) {
  return message.replace(/^Value error,\s*/i, '').trim();
}

function firstValidationMessage(detail: unknown[]): string | undefined {
  for (const item of detail) {
    if (!isRecord(item) || typeof item.msg !== 'string') continue;
    const message = cleanValidationMessage(item.msg);
    if (message) return message;
  }
  return undefined;
}

function validationFields(detail: unknown[]): ApiFieldErrors | undefined {
  const fields = new Map<string, string[]>();
  for (const item of detail) {
    if (
      !isRecord(item) ||
      !Array.isArray(item.loc) ||
      typeof item.msg !== 'string'
    )
      continue;

    const path = item.loc.slice(1);
    if (
      !path.length ||
      !path.every((part) => typeof part === 'string' || typeof part === 'number')
    )
      continue;

    const key = path.join('.');
    const messages = fields.get(key) ?? [];
    messages.push(cleanValidationMessage(item.msg));
    fields.set(key, messages);
  }
  return fields.size ? Object.fromEntries(fields) : undefined;
}

function parseErrorPayload(value: unknown, response: Response) {
  const { status } = response;
  const responseCode = response.headers.get('x-error-code') ?? undefined;
  const responseTrace = response.headers.get('x-trace-id') ?? undefined;
  if (!isRecord(value)) {
    return {
      code: responseCode ?? `HTTP_${status}`,
      message: DEFAULT_ERROR_MESSAGE,
      traceId: responseTrace,
      retryable: status >= 500 || status === 429,
    };
  }

  const fields = Array.isArray(value.detail)
    ? validationFields(value.detail)
    : isRecord(value.fields)
      ? Object.fromEntries(
          Object.entries(value.fields).filter(
            (entry): entry is [string, string | string[]] =>
              typeof entry[1] === 'string' ||
              (Array.isArray(entry[1]) &&
                entry[1].every((item) => typeof item === 'string')),
          ),
        )
      : undefined;
  const validationMessage = Array.isArray(value.detail)
    ? firstValidationMessage(value.detail)
    : undefined;

  return {
    code:
      responseCode ??
      (typeof value.code === 'string' ? value.code : `HTTP_${status}`),
    message:
      typeof value.detail === 'string'
        ? value.detail
        : (validationMessage ??
          (typeof value.message === 'string'
            ? value.message
            : DEFAULT_ERROR_MESSAGE)),
    fields,
    traceId: typeof value.traceId === 'string' ? value.traceId : responseTrace,
    retryable:
      typeof value.retryable === 'boolean'
        ? value.retryable
        : status >= 500 || status === 429,
  };
}

export async function readApiResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      // A proxy may send an HTML error page. Preserve its HTTP status below.
    }
  }

  if (!response.ok) {
    throw new ApiServiceError(
      response.status,
      parseErrorPayload(payload, response),
    );
  }

  if (payload === undefined) {
    throw new ApiServiceError(response.status, {
      code: 'INVALID_RESPONSE',
      message: INVALID_RESPONSE_MESSAGE,
      traceId: response.headers.get('x-trace-id') ?? undefined,
    });
  }

  return payload as T;
}

export function createHttpClient(
  baseUrl = '/api/v1',
  fetcher: typeof fetch = fetchFromSource,
): ApiClient {
  const base = baseUrl.replace(/\/$/, '');
  return {
    async request<T>(path: string, options: HttpRequestOptions = {}) {
      const headers = new Headers(options.headers);
      headers.set('Accept', 'application/json');
      if (options.body !== undefined)
        headers.set('Content-Type', 'application/json');

      const body = JSON.stringify(options.body);
      const deadline = AbortSignal.timeout(
        options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      );
      const signal = options.signal
        ? AbortSignal.any([options.signal, deadline])
        : deadline;
      try {
        signal.throwIfAborted();
        const response = await fetcher(`${base}/${path.replace(/^\//, '')}`, {
          method: options.method ?? 'GET',
          credentials: 'same-origin',
          headers,
          body,
          signal,
        });
        return await readApiResponse<T>(response);
      } catch (error) {
        if (signal.aborted && signal.reason === options.signal?.reason)
          throw signal.reason;
        if (signal.aborted) {
          throw new ApiServiceError(0, {
            code: 'REQUEST_TIMEOUT',
            message: 'Yêu cầu quá thời gian chờ.',
            retryable: true,
          });
        }
        if (error instanceof ApiServiceError) throw error;
        throw new ApiServiceError(0, {
          code: 'NETWORK_ERROR',
          message: 'Chưa kết nối được máy chủ. Hãy kiểm tra kết nối mạng.',
          retryable: true,
        });
      }
    },
  };
}
