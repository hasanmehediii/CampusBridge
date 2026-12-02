import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiPut } from '../../src/api/client';
import { clearCsrfToken } from '../../src/api/csrf';
import { ApiError, describeError, shouldRetry } from '../../src/api/errors';

beforeEach(() => {
  clearCsrfToken();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiGet', () => {
  it('calls the same-origin API with the session cookie and no CSRF lookup', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiGet('/tracks')).resolves.toEqual({ items: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/tracks');
    expect(init.method).toBe('GET');
    expect(init.credentials).toBe('same-origin');
    expect(init.body).toBeUndefined();
  });

  it('turns the standard error body into an ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json(
          {
            code: 'VALIDATION_FAILED',
            message: 'Invalid request',
            fieldErrors: [{ field: 'completed', message: 'must not be null' }, { bad: true }],
            requestId: 'req-1',
          },
          { status: 400 },
        ),
      ),
    );

    const error = await apiGet('/tracks').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Invalid request',
      fieldErrors: [{ field: 'completed', message: 'must not be null' }],
      requestId: 'req-1',
    });
  });

  it('handles error responses without a JSON body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('gateway down', { status: 502 })));

    await expect(apiGet('/tracks')).rejects.toMatchObject({ status: 502, code: 'HTTP_502' });
  });

  it('reports network failures as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiGet('/tracks')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });
});

describe('apiPut', () => {
  it('sends JSON with the CSRF header and reuses the cached token', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/v1/auth/csrf'
          ? Response.json({ headerName: 'X-XSRF-TOKEN', parameterName: '_csrf', token: 'abc' })
          : Response.json({ lessonId: 'l1', completed: true, completedAt: '2026-12-02T10:00:00Z' }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await apiPut('/lessons/l1/progress', { completed: true });
    await apiPut('/lessons/l1/progress', { completed: true });

    const csrfCalls = fetchMock.mock.calls.filter(([url]) => url === '/api/v1/auth/csrf');
    expect(csrfCalls).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(url).toBe('/api/v1/lessons/l1/progress');
    expect(init.method).toBe('PUT');
    expect(init.body).toBe('{"completed":true}');
    expect(init.headers).toMatchObject({ 'X-XSRF-TOKEN': 'abc', 'Content-Type': 'application/json' });
  });

  it('fetches a fresh CSRF token after a 403', async () => {
    let progressCalls = 0;
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/v1/auth/csrf') {
        return Promise.resolve(Response.json({ headerName: 'X-XSRF-TOKEN', token: 'tok' }));
      }
      progressCalls += 1;
      return Promise.resolve(
        progressCalls === 1
          ? Response.json({ code: 'FORBIDDEN', message: 'Denied', requestId: 'r' }, { status: 403 })
          : Response.json({ lessonId: 'l1', completed: true, completedAt: null }),
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiPut('/lessons/l1/progress', { completed: true })).rejects.toMatchObject({ status: 403 });
    await apiPut('/lessons/l1/progress', { completed: true });

    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/v1/auth/csrf')).toHaveLength(2);
  });
});

describe('error helpers', () => {
  it('describes errors for users without exposing internals', () => {
    expect(describeError(new ApiError(0, 'NETWORK', 'x'))).toMatch(/cannot be reached/);
    expect(describeError(new ApiError(401, 'UNAUTHENTICATED', 'x'))).toBe('Please sign in to continue.');
    expect(describeError(new ApiError(404, 'NOT_FOUND', 'x'))).toMatch(/could not be found/);
    expect(describeError(new ApiError(503, 'UNAVAILABLE', 'stack trace'))).toMatch(/temporarily unavailable/);
    expect(describeError(new Error('boom'))).toBe('Something went wrong. Try again.');
  });

  it('retries only network and server failures, at most twice', () => {
    expect(shouldRetry(0, new ApiError(404, 'NOT_FOUND', 'x'))).toBe(false);
    expect(shouldRetry(0, new ApiError(401, 'UNAUTHENTICATED', 'x'))).toBe(false);
    expect(shouldRetry(0, new ApiError(503, 'UNAVAILABLE', 'x'))).toBe(true);
    expect(shouldRetry(1, new ApiError(0, 'NETWORK', 'x'))).toBe(true);
    expect(shouldRetry(2, new ApiError(0, 'NETWORK', 'x'))).toBe(false);
  });
});
