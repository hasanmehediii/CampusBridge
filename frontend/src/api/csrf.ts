import { ApiError, toApiError } from './errors';

export interface CsrfToken {
  headerName: string;
  token: string;
}

let cached: Promise<CsrfToken> | null = null;

/**
 * Fetches the session's CSRF token from `GET /api/v1/auth/csrf` (SYSTEM_DESIGN section 10) and caches it.
 * The backend returns `{headerName: 'X-CSRF-TOKEN', token}`. Clear the cache after login, registration and logout.
 */
export function getCsrfToken(): Promise<CsrfToken> {
  cached ??= fetchCsrfToken().catch((error: unknown) => {
    cached = null;
    throw error;
  });
  return cached;
}

/** Drops the cached token, for example after login, logout or a 403 response. */
export function clearCsrfToken(): void {
  cached = null;
}

async function fetchCsrfToken(): Promise<CsrfToken> {
  let response: Response;
  try {
    response = await fetch('/api/v1/auth/csrf', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Network request failed');
  }
  if (!response.ok) {
    throw await toApiError(response);
  }
  const body: unknown = await response.json();
  if (
    typeof body !== 'object' ||
    body === null ||
    !('headerName' in body) ||
    typeof body.headerName !== 'string' ||
    !('token' in body) ||
    typeof body.token !== 'string'
  ) {
    throw new ApiError(response.status, 'CSRF_INVALID', 'The CSRF token response was not understood');
  }
  return { headerName: body.headerName, token: body.token };
}
