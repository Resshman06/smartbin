import { API_BASE_URL, API_KEY, API_TIMEOUT_MS } from '../config';

// The backend wraps every reply: { success: true, data } or { success: false, error }
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('API URL not set');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'X-API-Key': API_KEY,
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
      signal: controller.signal,
    });

    const text = await res.text();
    let body: any = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!res.ok) {
      const message =
        body && typeof body.error === 'string'
          ? body.error
          : `Server error (${res.status})`;
      throw new Error(message);
    }

    if (!body || body.success !== true) {
      throw new Error('Unexpected response format');
    }

    return body.data as T;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('Server did not respond in time');
    }
    if (e instanceof TypeError) {
      throw new Error('Cannot reach the server');
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path);
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) });
}