import {
  apiRequest,
  clearAccessToken,
  refreshSessionRequest,
  setAccessToken,
} from './apiClient';

export async function registerUser(data) {
  const response = await apiRequest('/auth/register', {
    method: 'POST',
    body: data,
    skipAuth: true,
  });
  return response?.data;
}

export async function loginUser(credentials) {
  const response = await apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
    skipAuth: true,
  });
  if (response?.data?.accessToken) {
    setAccessToken(response.data.accessToken);
  }
  return response?.data;
}

export async function refreshSession() {
  return refreshSessionRequest();
}

export async function logoutUser() {
  try {
    await apiRequest('/auth/logout', {
      method: 'POST',
      skipAuth: true,
    });
  } finally {
    clearAccessToken();
  }
}

export async function fetchCurrentUser() {
  const response = await apiRequest('/auth/me', { method: 'GET' });
  return response?.data?.user;
}
