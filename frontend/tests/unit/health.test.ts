import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkBackendHealth } from '../../src/api/health';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('checkBackendHealth', () => {
  it('accepts an UP response from the same origin', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ status: 'UP' }));
    vi.stubGlobal('fetch', fetchMock);
    const signal = new AbortController().signal;

    await expect(checkBackendHealth(signal)).resolves.toEqual({ status: 'UP' });
    expect(fetchMock).toHaveBeenCalledWith('/actuator/health', { signal });
  });

  it('rejects an unavailable backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    await expect(checkBackendHealth()).rejects.toThrow('Backend health check failed');
  });

  it('rejects a successful HTTP response without UP status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ status: 'UNKNOWN' })));
    await expect(checkBackendHealth()).rejects.toThrow('Backend health check did not report UP');
  });
});
