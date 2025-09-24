// API service for backend communication with enhanced error handling
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

// Request interceptor
const interceptRequest = async (url, options = {}) => {
  const token = localStorage.getItem('accessToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };

  return {
    ...options,
    headers,
    mode: 'cors',
    credentials: 'include',
  };
};

// Response interceptor
const handleResponse = async (response) => {
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `HTTP error! status: ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
};

// Generic API request function
const apiRequest = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}${endpoint}`;
    const interceptedOptions = await interceptRequest(url, options);
    const response = await fetch(url, interceptedOptions);
    return await handleResponse(response);
  } catch (error) {
    console.error(`API Request Error [${endpoint}]:`, error);
    if (error.status === 401) {
      localStorage.removeItem('accessToken');
      window.location.href = '/login';
    }
    throw error;
  }
};

const api = {
  // Auth
  login: async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data.token) localStorage.setItem('accessToken', data.token);
    return data;
  },

  signup: (userData) => apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  }),

  logout: () => {
    localStorage.removeItem('accessToken');
    return apiRequest('/api/auth/logout', { method: 'POST' });
  },
  
  // Parking lots
  getParkingLots: (filters = {}) => {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v != null && v !== '' && query.append(k, v));
    return apiRequest(`/api/parking-lots?${query}`);
  },

  getParkingLot: (id) => apiRequest(`/api/parking-lots/${id}`),
  
  createParkingLot: (data) => apiRequest('/api/parking-lots', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateParkingLot: (id, data) => apiRequest(`/api/parking-lots/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteParkingLot: (id) => apiRequest(`/api/parking-lots/${id}`, {
    method: 'DELETE'
  }),

  // Bookings
  getBookings: (filters = {}) => {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v != null && v !== '' && query.append(k, v));
    return apiRequest(`/api/bookings?${query}`);
  },
  
  getBooking: (id) => apiRequest(`/api/bookings/${id}`),
  
  createBooking: (data) => apiRequest('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  getAvailableTimeSlots: (parkingSpaceId, date) => {
    return apiRequest(`/api/parking-spaces/${parkingSpaceId}/availability?date=${date}`);
  },
  
  checkParkingSpaceAvailability: (parkingSpaceId, startTime, endTime) => {
    return apiRequest(`/api/parking-spaces/${parkingSpaceId}/check-availability`, {
      method: 'POST',
      body: JSON.stringify({ startTime, endTime })
    });
  },

  // User
  getProfile: () => apiRequest('/api/users/me'),
  
  updateProfile: (data) => apiRequest('/api/users/me', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  // Favorites
  getFavorites: () => apiRequest('/api/users/me/favorites'),
  
  addFavorite: (parkingLotId) => apiRequest('/api/users/me/favorites', {
    method: 'POST',
    body: JSON.stringify({ parkingLotId })
  }),
  
  removeFavorite: (parkingLotId) => apiRequest(`/api/users/me/favorites/${parkingLotId}`, {
    method: 'DELETE'
  }),

  // Admin
  getAllUsers: () => apiRequest('/api/admin/users'),
  
  // Owner
  getOwnerParkingLots: () => apiRequest('/api/owner/parking-lots'),
  
  // Search
  searchParkingLots: (query, filters = {}) => {
    const params = new URLSearchParams({ q: query });
    Object.entries(filters).forEach(([k, v]) => v != null && v !== '' && params.append(k, v));
    return apiRequest(`/api/search/parking-lots?${params}`);
  },
  
  // Health check
  healthCheck: () => apiRequest('/health')
};

export default api;
