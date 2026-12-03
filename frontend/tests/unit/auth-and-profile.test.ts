import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiDelete, apiPost, apiUpload } from '../../src/api/client';
import { clearCsrfToken } from '../../src/api/csrf';
import { ApiError } from '../../src/api/errors';
import { fieldError, formError } from '../../src/components/form';
import { fetchMe } from '../../src/features/auth/api';
import { homeFor } from '../../src/features/auth/types';
import { checkCvFile, MAX_CV_BYTES } from '../../src/features/profile/api';

const csrf = () => Response.json({ headerName: 'X-CSRF-TOKEN', token: 'tok-1' });

beforeEach(() => {
  clearCsrfToken();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mutations', () => {
  it('apiPost sends JSON with the CSRF header from the server', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(Response.json({ id: 'u1' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiPost('/auth/login', { email: 'a@b.c', password: 'x' })).resolves.toEqual({ id: 'u1' });
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe('/api/v1/auth/login');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['X-CSRF-TOKEN']).toBe('tok-1');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"email":"a@b.c","password":"x"}');
  });

  it('apiDelete resolves on 204 without reading a body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(new Response(null, { status: 204 })));
    await expect(apiDelete('/students/me/cvs/1')).resolves.toBeUndefined();
  });

  it('apiUpload sends multipart form data and lets the browser set the content type', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(Response.json({ id: 'cv1' }, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const file = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });

    await apiUpload('/students/me/cvs', file);
    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get('file')).toBeInstanceOf(File);
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });
});

describe('fetchMe', () => {
  it('returns null when there is no session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ code: 'UNAUTHENTICATED', message: 'x' }, { status: 401 })));
    await expect(fetchMe()).resolves.toBeNull();
  });

  it('rethrows other failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ code: 'INTERNAL_ERROR', message: 'x' }, { status: 500 })));
    await expect(fetchMe()).rejects.toBeInstanceOf(ApiError);
  });
});

describe('forms', () => {
  it('maps field errors and business errors', () => {
    const validation = new ApiError(400, 'VALIDATION_FAILED', 'Some fields are invalid', [{ field: 'email', message: 'must be a well-formed email address' }]);
    expect(fieldError(validation, 'email')).toBe('must be a well-formed email address');
    expect(fieldError(validation, 'password')).toBeUndefined();
    expect(formError(validation)).toBe('Check the highlighted fields.');
    expect(formError(new ApiError(409, 'EMAIL_TAKEN', 'This email is already registered'))).toBe('This email is already registered');
    expect(formError(new ApiError(0, 'NETWORK', 'x'))).toMatch(/cannot be reached/);
    expect(formError(null)).toBeNull();
  });

  it('sends each role to its home page', () => {
    expect(homeFor('STUDENT')).toBe('/profile');
    expect(homeFor('RECRUITER')).toBe('/recruiter');
    expect(homeFor('ADMIN')).toBe('/admin/organizations');
  });
});

describe('checkCvFile', () => {
  it('accepts a small PDF and rejects other files', () => {
    expect(checkCvFile(new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' }))).toBeNull();
    expect(checkCvFile(new File(['x'], 'cv.docx', { type: 'application/msword' }))).toMatch(/PDF/);
    expect(checkCvFile(new File([], 'cv.pdf', { type: 'application/pdf' }))).toMatch(/empty/);
    expect(checkCvFile(new File([new Uint8Array(MAX_CV_BYTES + 1)], 'cv.pdf', { type: 'application/pdf' }))).toMatch(/5 MB/);
  });
});
