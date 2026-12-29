export const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined' && process.env.API_URL) {
    return new URL(`/api/v1${normalizedPath}`, process.env.API_URL).toString();
  }
  return `${API_URL}${normalizedPath}`;
}

export async function apiFetch(path: string, init: RequestInit = {}, retryOn401 = true): Promise<Response> {
  const res = await fetch(resolveApiUrl(path), {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 401 && retryOn401 && path !== '/auth/refresh' && path !== '/auth/login' && path !== '/auth/register') {
    const refreshRes = await fetch(resolveApiUrl('/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (refreshRes.ok) {
      return apiFetch(path, init, false);
    }
  }

  return res;
}
