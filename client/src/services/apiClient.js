const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api'
).replace(/\/+$/, '');

const HEALTH_URL = `${API_BASE_URL.replace(/\/api$/, '')}/health`;

let inMemoryAccessToken = null;
let refreshPromise = null;
let authListeners = new Set();

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function clearAccessToken() {
  inMemoryAccessToken = null;
}

export function subscribeAuthEvents(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

function notifyAuthChange(event) {
  for (const listener of authListeners) {
    listener(event);
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, data = null, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.isNetworkError = isNetworkError;
  }
}

const AUTH_SKIP_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

async function executeRefresh() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        });

        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.data?.accessToken) {
          clearAccessToken();
          notifyAuthChange({ type: 'LOGOUT' });
          return null;
        }

        setAccessToken(payload.data.accessToken);
        notifyAuthChange({
          type: 'SESSION_REFRESHED',
          user: payload.data.user,
          accessToken: payload.data.accessToken,
        });
        return payload.data;
      } catch {
        clearAccessToken();
        notifyAuthChange({ type: 'LOGOUT' });
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function refreshSessionRequest() {
  const data = await executeRefresh();
  if (!data) {
    throw new ApiError('Session expired. Please sign in again.', 401);
  }
  return data;
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    _isRetry = false,
  } = options;

  const requestHeaders = {
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth && inMemoryAccessToken) {
    requestHeaders.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body:
        body !== undefined && !(body instanceof FormData)
          ? JSON.stringify(body)
          : body,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the backend API server. Verify the Express server is running on port 3001.',
      0,
      null,
      true
    );
  }

  // Handle expired access token once per request (prevent infinite refresh loops)
  const shouldAttemptRefresh =
    response.status === 401 &&
    !_isRetry &&
    !skipAuth &&
    !AUTH_SKIP_REFRESH_PATHS.some((p) => path.startsWith(p));

  if (shouldAttemptRefresh) {
    const refreshed = await executeRefresh();
    if (refreshed?.accessToken) {
      return apiRequest(path, { ...options, _isRetry: true });
    }
    throw new ApiError('Session expired. Please sign in again.', 401);
  }

  if (response.status === 204) {
    return null;
  }

  let parsed = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    parsed = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const message =
      parsed?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, parsed, false);
  }

  return parsed;
}

export async function checkApiHealth() {
  try {
    const response = await fetch(HEALTH_URL, { method: 'GET' });
    if (!response.ok) {
      return { online: false, database: 'unknown' };
    }
    const data = await response.json();
    return {
      online: data?.status === 'ok',
      database: data?.database || 'unknown',
      port: data?.port,
    };
  } catch {
    return { online: false, database: 'unreachable' };
  }
}
