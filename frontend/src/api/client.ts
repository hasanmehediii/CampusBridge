import { clearCsrfToken, getCsrfToken } from './csrf';
import { ApiError, toApiError } from './errors';

const API_BASE = '/api/v1';

/** List response shape shared by every paginated endpoint. */
export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

/**
 * Typed same-origin client for `/api/v1`. Sends the session cookie, never stores tokens, and adds the
 * CSRF header to mutations. Response types follow docs/openapi.yaml.
 */
export function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return request<T>('GET', path, undefined, signal);
}

export function apiPut<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>('PUT', path, body, signal);
}

export function apiPost<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>('POST', path, body, signal);
}

export function apiPatch<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return request<T>('PATCH', path, body, signal);
}

export function apiDelete(path: string, signal?: AbortSignal): Promise<void> {
  return request<void>('DELETE', path, undefined, signal);
}

/** Multipart upload of one file in a part named `file`. The browser sets the multipart boundary. */
export function apiUpload<T>(path: string, file: File, signal?: AbortSignal): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  return request<T>('POST', path, form, signal);
}

async function request<T>(method: string, path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method !== 'GET') {
    const csrf = await getCsrfToken();
    headers[csrf.headerName] = csrf.token;
  }
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      credentials: 'same-origin',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(0, 'NETWORK', 'Network request failed');
  }

  if (!response.ok) {
    if (response.status === 403) {
      clearCsrfToken();
    }
    throw await toApiError(response);
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }
  // Callers rely on the documented contract for the response type.
  return (await response.json()) as T;
}
