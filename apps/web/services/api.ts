const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
type ApiResponse<T> = { success: boolean; message: string; data: T };

let refreshPromise: Promise<string> | null = null;

async function performRefresh(): Promise<string> {
  const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
    let errorMessage = 'Failed to refresh token';
    try {
      const body = (await response.json()) as ApiResponse<unknown>;
      errorMessage = body.message || errorMessage;
    } catch {
      // Ignore JSON parse error, use default error message
    }
    throw new Error(errorMessage);
  }

  const body = (await response.json()) as ApiResponse<{ accessToken: string }>;
  const newAccessToken = body.data.accessToken;
  if (typeof window !== 'undefined') {
    localStorage.setItem('accessToken', newAccessToken);
  }
  return newAccessToken;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const getAccessToken = () => typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  const makeRequest = async (tokenToUse: string | null) => {
    return fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {}),
        ...init.headers,
      },
    });
  };

  const token = getAccessToken();
  let response = await makeRequest(token);

  const isAuthPath = path.startsWith('/auth/login') || path.startsWith('/auth/register') || path.startsWith('/auth/refresh');
  const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;

  if (response.status === 401 && !isAuthPath && refreshToken) {
    try {
      if (!refreshPromise) {
        refreshPromise = performRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      const newAccessToken = await refreshPromise;
      response = await makeRequest(newAccessToken);
    } catch (error) {
      throw error;
    }
  }

  const body = (await response.json()) as ApiResponse<T>;
  if (!response.ok) throw new Error(body.message);
  return body.data;
}
