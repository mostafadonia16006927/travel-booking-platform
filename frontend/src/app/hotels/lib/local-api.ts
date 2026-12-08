/**
 * STAND-IN for the project's shared `api` object, used only until the leader's real one exists.
 * Same usage as an axios instance: api.get(url, { params }), api.post(url, body), api.patch(...), api.delete(...).
 *
 * - Talks to NEXT_PUBLIC_API_URL (default http://localhost:3001/api). Ask the leader for the real backend address.
 * - credentials: 'include' sends the httpOnly login cookie, so admin requests work after logging in.
 * - Failures are thrown as errors that carry { response: { status, data } }, like axios does.
 *
 * When the leader's api file exists, open hotels-api.ts and replace the import line (see the note there)
 * and you can delete this file.
 */
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api').replace(/\/$/, '');

type Params = Record<string, string | number | boolean | undefined | null>;
interface RequestConfig {
  params?: Params;
}

async function request(method: string, url: string, body?: unknown, config?: RequestConfig) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(config?.params ?? {})) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const qs = query.toString();

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${url}${qs ? `?${qs}` : ''}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running and the API address is correct.');
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message = (data as { message?: string | string[] } | null)?.message;
    const readable = Array.isArray(message) ? message.join(', ') : message;
    throw Object.assign(new Error(readable ?? `Request failed with status ${response.status}`), {
      response: { status: response.status, data },
    });
  }
  return { data, status: response.status, config: {} };
}

const api = {
  get: (url: string, config?: RequestConfig) => request('GET', url, undefined, config),
  post: (url: string, body?: unknown, config?: RequestConfig) => request('POST', url, body, config),
  patch: (url: string, body?: unknown, config?: RequestConfig) => request('PATCH', url, body, config),
  delete: (url: string, config?: RequestConfig) => request('DELETE', url, undefined, config),
};

export default api;
