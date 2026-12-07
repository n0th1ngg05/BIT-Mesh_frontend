import { tokenStore } from './auth';

/** Error from the dashboard service. status 0 means the service could not be reached at all. */
export class ApiError extends Error {
  status: number;
  body: unknown;
  /** The service's `detail` when it is a plain string, for example `not_testbench`. */
  code?: string;
  constructor(status: number, message: string, body: unknown, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.code = code;
  }
}

export interface Api {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
}

export interface ApiOptions {
  getToken: () => string | null;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

function describe(body: unknown, fallback: string): { message: string; code?: string } {
  if (body && typeof body === 'object' && 'detail' in body) {
    const d = (body as { detail: unknown }).detail;
    if (typeof d === 'string') return { message: d, code: d };
    return { message: JSON.stringify(d) };
  }
  return { message: fallback };
}

export function createApi(opts: ApiOptions): Api {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    const token = opts.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    let res: Response;
    try {
      res = await (opts.fetchImpl ?? fetch)(`${opts.baseUrl ?? ''}${path}`, init);
    } catch {
      throw new ApiError(0, 'Dashboard service unreachable', null);
    }
    let parsed: unknown = null;
    const text = await res.text();
    if (text) {
      try { parsed = JSON.parse(text); } catch { parsed = text; }
    }
    if (!res.ok) {
      const { message, code } = describe(parsed, `HTTP ${res.status}`);
      throw new ApiError(res.status, message, parsed, code);
    }
    return parsed as T;
  }
  return {
    get: (p) => call('GET', p),
    post: (p, b) => call('POST', p, b),
    put: (p, b) => call('PUT', p, b),
  };
}

/** The shared client: always reads the current in-memory token. */
export const api: Api = createApi({ getToken: () => tokenStore.get() });
