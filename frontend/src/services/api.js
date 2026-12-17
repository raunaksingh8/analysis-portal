import { getAuthToken } from '../utils/auth.js';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export class ApiError extends Error {
  constructor(message, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, { method = 'GET', body = null, auth = true, allow404 = false } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getAuthToken();
    if (!token) {
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to connect to the backend server. Please verify the server is running.',
      0,
      true
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 404 && allow404) {
    return null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new ApiError(
        data?.message || 'Unauthorized. Please sign in again.',
        401
      );
    }
    if (response.status === 400) {
      throw new ApiError(
        data?.message || 'Invalid request or missing required fields.',
        400
      );
    }
    if (response.status === 403) {
      throw new ApiError(
        data?.message || 'Access denied.',
        403
      );
    }
    if (response.status === 404) {
      throw new ApiError(
        data?.message || 'No Data found.',
        404
      );
    }
    throw new ApiError(
      data?.message || 'Server error occurred while processing the request.',
      response.status
    );
  }

  return data;
}

export async function loginUser(phoneNumber, password) {
  return request('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: {
      phone_number: phoneNumber,
      password,
    },
  });
}

export async function fetchUnions() {
  const res = await request('/api/getunions', { allow404: true });
  return res?.data || [];
}

export async function fetchReports() {
  const res = await request('/api/reports', { allow404: true });
  return res?.data || [];
}

export async function fetchDatKpi(reportId) {
  const res = await request(`/api/datkpisummary/${encodeURIComponent(reportId)}`, {
    allow404: true,
  });
  return res?.data || null;
}

export async function saveDatKpi(reportId, payload) {
  return request(`/api/datkpisummary/${encodeURIComponent(reportId)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function fetchDatUnions(reportId) {
  const res = await request(`/api/datuniondata/${encodeURIComponent(reportId)}`, {
    allow404: true,
  });
  return res?.data || [];
}

export async function saveDatUnions(reportId, unions) {
  return request(`/api/datuniondata/${encodeURIComponent(reportId)}`, {
    method: 'PUT',
    body: { unions },
  });
}

export async function fetchBmcKpi(reportId) {
  const res = await request(`/api/bmckpisummary/${encodeURIComponent(reportId)}`, {
    allow404: true,
  });
  return res?.data || null;
}

export async function saveBmcKpi(reportId, payload) {
  return request(`/api/bmckpisummary/${encodeURIComponent(reportId)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function fetchBmcUnions(reportId) {
  const res = await request(`/api/bmcuniondata/${encodeURIComponent(reportId)}`, {
    allow404: true,
  });
  return res?.data || [];
}

export async function saveBmcUnions(reportId, unions) {
  return request(`/api/bmcuniondata/${encodeURIComponent(reportId)}`, {
    method: 'PUT',
    body: { unions },
  });
}
