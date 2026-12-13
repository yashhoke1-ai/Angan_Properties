
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api, { getCsrfToken } from '../services/api';

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError('');

      await getCsrfToken();

      const response = await api.post('accounts/login/', {
        username,
        password,
      });

      const role = response.data.user.role;

      if (role === 'admin') {
        navigate('/admin-dashboard');
      } else {
        navigate('/customer-dashboard');
      }

    } catch (err) {
      console.error('Login error:', err);

      setError(
        err.response?.data?.error ||
        'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '60px 0', maxWidth: '450px' }}>
      <h1>Welcome Back</h1>

      <p style={{ margin: '10px 0 25px' }}>
        Login to your Angan Properties account.
      </p>

      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: '20px' }}>
          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your username"
            required
            style={{ width: '100%', padding: '12px', marginTop: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '8px' }}>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
            style={{ width: '100%', padding: '12px', marginTop: '8px' }}
          />
        </div>

        <div style={{ textAlign: 'right', marginBottom: '20px' }}>
          <Link
            to="/forgot-password"
            style={{ color: '#2563eb', textDecoration: 'none' }}
          >
            Forgot Password?
          </Link>
        </div>

        {error && (
          <p style={{ color: 'red', marginBottom: '15px' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{ width: '100%', padding: '12px' }}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}

export default Login;
