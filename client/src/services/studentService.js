import { apiRequest } from './apiClient';

export async function getAllStudents(params = {}) {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.search && params.search.trim()) searchParams.set('search', params.search.trim());
  if (params.sort) searchParams.set('sort', params.sort);
  if (params.order) searchParams.set('order', params.order);
  if (params.isActive === 'true' || params.isActive === 'false') {
    searchParams.set('isActive', params.isActive);
  }

  const query = searchParams.toString();
  return apiRequest(`/students${query ? `?${query}` : ''}`, { method: 'GET' });
}

export async function getStudentStats() {
  const response = await apiRequest('/students/stats', { method: 'GET' });
  return response?.data;
}

export async function getStudentById(id) {
  const response = await apiRequest(`/students/${id}`, { method: 'GET' });
  return response?.data;
}

export async function createStudent(data) {
  const response = await apiRequest('/students', {
    method: 'POST',
    body: data,
  });
  return response?.data;
}

export async function updateStudent(id, data) {
  const response = await apiRequest(`/students/${id}`, {
    method: 'PUT',
    body: data,
  });
  return response?.data;
}

export async function patchStudent(id, data) {
  const response = await apiRequest(`/students/${id}`, {
    method: 'PATCH',
    body: data,
  });
  return response?.data;
}

export async function deleteStudent(id) {
  await apiRequest(`/students/${id}`, {
    method: 'DELETE',
  });
  return null;
}
