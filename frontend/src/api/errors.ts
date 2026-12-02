export interface FieldError {
  field: string;
  message: string;
}

/** Error returned by the CampusBridge API, or a network failure (status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldError[];
  readonly requestId: string | null;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: FieldError[] = [],
    requestId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

function isFieldError(value: unknown): value is FieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

/** Builds an ApiError from a failed response, using the standard `{code,message,fieldErrors,requestId}` body when present. */
export async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown = null;
  if (response.headers.get('content-type')?.includes('json')) {
    body = await response.json().catch(() => null);
  }

  if (typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string') {
    const message = 'message' in body && typeof body.message === 'string' ? body.message : response.statusText;
    const fieldErrors =
      'fieldErrors' in body && Array.isArray(body.fieldErrors) ? body.fieldErrors.filter(isFieldError) : [];
    const requestId = 'requestId' in body && typeof body.requestId === 'string' ? body.requestId : null;
    return new ApiError(response.status, body.code, message, fieldErrors, requestId);
  }

  return new ApiError(response.status, `HTTP_${response.status}`, response.statusText || 'Request failed');
}

/** A short, user-facing explanation for an error from any query or mutation. */
export function describeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Try again.';
  }
  switch (true) {
    case error.status === 0:
      return 'CampusBridge cannot be reached. Check your connection and try again.';
    case error.status === 401:
      return 'Please sign in to continue.';
    case error.status === 403:
      return 'You do not have access to this.';
    case error.status === 404:
      return 'This could not be found. It may have been moved or unpublished.';
    case error.status >= 500:
      return 'CampusBridge is temporarily unavailable. Try again in a moment.';
    default:
      return error.message || 'The request could not be completed.';
  }
}

/** Retry only failures that may succeed later: network errors and server errors. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status > 0 && error.status < 500) {
    return false;
  }
  return failureCount < 2;
}
