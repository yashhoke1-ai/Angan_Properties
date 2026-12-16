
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

export const getCsrfToken = async () => {
  const response = await api.get('accounts/csrf/');
  const csrfToken = response.data.csrfToken;

  if (csrfToken) {
    api.defaults.headers.common['X-CSRFToken'] = csrfToken;
  }

  return response.data;
};
export default api;
