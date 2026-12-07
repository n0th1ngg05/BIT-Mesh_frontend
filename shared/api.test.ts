import { createApi, ApiError } from './api';

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
}

describe('api client', () => {
  it('adds the bearer token to GET requests', async () => {
    const f = fakeFetch(200, { ok: true });
    const api = createApi({ getToken: () => 'viewer-secret', fetchImpl: f as unknown as typeof fetch });
    await api.get('/api/status');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/status');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer viewer-secret');
  });

  it('sends POST bodies as JSON with the token', async () => {
    const f = fakeFetch(200, {});
    const api = createApi({ getToken: () => 't', fetchImpl: f as unknown as typeof fetch });
    await api.post('/api/reviews/7/decision', { action: 'approve' });
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ action: 'approve' }));
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('sends no Authorization header when there is no token', async () => {
    const f = fakeFetch(200, {});
    const api = createApi({ getToken: () => null, fetchImpl: f as unknown as typeof fetch });
    await api.get('/api/status');
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('turns an error response into an ApiError carrying status and the service body', async () => {
    const f = fakeFetch(409, { detail: 'review already decided' });
    const api = createApi({ getToken: () => 't', fetchImpl: f as unknown as typeof fetch });
    const err = (await api.post('/api/reviews/7/decision', {}).catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(409);
    expect(err.message).toContain('review already decided');
  });

  it('reports not_testbench cleanly', async () => {
    const f = fakeFetch(403, { detail: 'not_testbench' });
    const api = createApi({ getToken: () => 't', fetchImpl: f as unknown as typeof fetch });
    const err = (await api.get('/api/testbench/conditions').catch((e) => e)) as ApiError;
    expect(err.status).toBe(403);
    expect(err.code).toBe('not_testbench');
  });

  it('reports an unreachable service as status 0', async () => {
    const f = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    const api = createApi({ getToken: () => 't', fetchImpl: f as unknown as typeof fetch });
    const err = (await api.get('/api/status').catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
  });
});
