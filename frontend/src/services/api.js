
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://angan-properties.onrender.com/api/'
    : 'http://localhost:8000/api/');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Store the CSRF token returned by Django.
let csrfToken = null;

// Retrieve a fresh CSRF token.
export const getCsrfToken = async () => {
  const response = await api.get('accounts/csrf/');

  csrfToken = response.data.csrfToken;

  if (csrfToken) {
    api.defaults.headers.common['X-CSRFToken'] = csrfToken;
  }

  return response.data;
};

// Automatically attach CSRF token to unsafe requests.
api.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase();

  const unsafeMethods = ['post', 'put', 'patch', 'delete'];

  if (unsafeMethods.includes(method)) {
    if (!csrfToken) {
      await getCsrfToken();
    }

    if (csrfToken) {
      config.headers['X-CSRFToken'] = csrfToken;
    }
  }

  return config;
});

export default api;
