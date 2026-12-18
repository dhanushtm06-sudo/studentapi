import { apiRequest } from './apiClient';

export async function submitContactForm(data) {
  const response = await apiRequest('/contact', {
    method: 'POST',
    body: data,
    skipAuth: true,
  });
  return response?.data;
}
