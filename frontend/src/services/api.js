
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://angan-properties.onrender.com/api/'
    : 'http://localhost:8000/api/');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Store the latest CSRF token.
let csrfToken = null;

// Prevent duplicate simultaneous CSRF requests.
let csrfRequest = null;

// Fetch a fresh CSRF token from Django.
export const getCsrfToken = async () => {
  if (!csrfRequest) {
    csrfRequest = api.get('accounts/csrf/')
      .then((response) => {
        csrfToken = response.data.csrfToken;
        return response.data;
      })
      .finally(() => {
        csrfRequest = null;
      });
  }

  return csrfRequest;
};

// Always refresh CSRF before unsafe requests.
api.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase();

  const unsafeMethods = ['post', 'put', 'patch', 'delete'];

  if (unsafeMethods.includes(method)) {
    await getCsrfToken();

    if (csrfToken) {
      config.headers.set('X-CSRFToken', csrfToken);
    }
  }

  return config;
});

export default api;
