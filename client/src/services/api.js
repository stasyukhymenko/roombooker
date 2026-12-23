const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
const TOKEN_KEY = 'roombooker_token';
const USER_KEY = 'roombooker_user';
const GET_CACHE_TTL = 45_000;

const responseCache = new Map();
const pendingRequests = new Map();
let cacheVersion = 0;

const cloneData = (data) => {
  if (typeof structuredClone === 'function') {
    return structuredClone(data);
  }

  return JSON.parse(JSON.stringify(data));
};

export const clearApiCache = (patterns = []) => {
  cacheVersion += 1;

  if (patterns.length === 0) {
    responseCache.clear();
    pendingRequests.clear();
    return;
  }

  [...responseCache.keys()].forEach((key) => {
    if (patterns.some((pattern) => key.includes(pattern))) {
      responseCache.delete(key);
    }
  });

  [...pendingRequests.keys()].forEach((key) => {
    if (patterns.some((pattern) => key.includes(pattern))) {
      pendingRequests.delete(key);
    }
  });
};

export const getStoredAuth = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const userText = localStorage.getItem(USER_KEY);

  if (!token || !userText) {
    return { token: null, user: null };
  }

  try {
    return {
      token,
      user: JSON.parse(userText),
    };
  } catch (_error) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return { token: null, user: null };
  }
};

export const storeAuth = ({ token, user }) => {
  clearApiCache();
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const updateStoredUser = (user) => {
  clearApiCache(['/auth/me', '/users']);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearAuth = () => {
  clearApiCache();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const request = async (path, options = {}) => {
  const { useCache = true, cacheTtl = GET_CACHE_TTL, ...fetchOptions } = options;
  const token = localStorage.getItem(TOKEN_KEY);
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const cacheKey = `${token || 'public'}:${path}`;
  const requestCacheVersion = cacheVersion;

  if (method === 'GET' && useCache) {
    const cached = responseCache.get(cacheKey);

    if (cached && Date.now() - cached.createdAt < cacheTtl) {
      return cloneData(cached.data);
    }

    const pendingRequest = pendingRequests.get(cacheKey);

    if (pendingRequest) {
      return cloneData(await pendingRequest);
    }
  }

  const headers = {
    'Content-Type': 'application/json',
    ...fetchOptions.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const runRequest = async () => {
    const response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      headers,
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : {};

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    if (method === 'GET' && useCache && requestCacheVersion === cacheVersion) {
      responseCache.set(cacheKey, {
        createdAt: Date.now(),
        data: cloneData(data),
      });
    }

    return data;
  };

  if (method === 'GET' && useCache) {
    const pendingRequest = runRequest().finally(() => {
      pendingRequests.delete(cacheKey);
    });

    pendingRequests.set(cacheKey, pendingRequest);
    return cloneData(await pendingRequest);
  }

  return runRequest();
};

export const authApi = {
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyEmail: (token) =>
    request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendVerification: (payload) =>
    request('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (payload) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetPassword: (payload) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then((data) => {
      clearApiCache(['/auth/me', '/users']);
      return data;
    }),
  changePassword: (payload) =>
    request('/auth/me/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteProfile: () =>
    request('/auth/me', {
      method: 'DELETE',
    }).then((data) => {
      clearApiCache();
      return data;
    }),
};

export const roomsApi = {
  list: () => request('/rooms'),
  manageable: () => request('/rooms/manageable'),
  get: (id) => request(`/rooms/${id}`),
  create: (payload) =>
    request('/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((data) => {
      clearApiCache(['/rooms', '/bookings']);
      return data;
    }),
  update: (id, payload) =>
    request(`/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then((data) => {
      clearApiCache(['/rooms', '/bookings']);
      return data;
    }),
  remove: (id) =>
    request(`/rooms/${id}`, {
      method: 'DELETE',
    }).then((data) => {
      clearApiCache(['/rooms', '/bookings']);
      return data;
    }),
};

export const bookingsApi = {
  mine: () => request('/bookings/my'),
  all: () => request('/bookings'),
  create: (payload) =>
    request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((data) => {
      clearApiCache(['/bookings']);
      return data;
    }),
  availability: (roomId, month) =>
    request(`/bookings/room/${roomId}/availability?month=${encodeURIComponent(month)}`),
  cancel: (id) =>
    request(`/bookings/${id}/cancel`, {
      method: 'PUT',
    }).then((data) => {
      clearApiCache(['/bookings']);
      return data;
    }),
  updateStatus: (id, status) =>
    request(`/bookings/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }).then((data) => {
      clearApiCache(['/bookings']);
      return data;
    }),
};

export const usersApi = {
  list: () => request('/users'),
};
