
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api, { getCsrfToken } from '../services/api';
import './Login.css';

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
    <div className="login-page">

      {/* EDITORIAL IMAGE SECTION */}
      <section className="login-visual">
        <div className="login-visual-content">
          <span className="login-visual-eyebrow">
            WELCOME TO ANGAN
          </span>

          <h2>
            Find a place
            <br />
            to call home.
          </h2>

          <p>
            Discover thoughtfully selected properties and
            connect with people to find your next place.
          </p>
        </div>
      </section>

      {/* LOGIN FORM */}
      <section className="login-form-side">
        <div className="login-form-container">

          <span className="login-form-eyebrow">
            YOUR PERSONAL SPACE
          </span>

          <h1>Welcome Back</h1>

          <p className="login-form-description">
            Sign in to your Angan Properties account
            and continue your property journey.
          </p>

          <form className="login-form" onSubmit={handleLogin}>

            <div className="login-field">
              <label htmlFor="login-username">
                Username
              </label>

              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password">
                Password
              </label>

              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="login-forgot">
              <Link to="/forgot-password">
                Forgot Password?
              </Link>
            </div>

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? (
                'Signing In...'
              ) : (
                <>
                  Sign In
                  <ArrowRight
                    size={17}
                    style={{ marginLeft: '9px', verticalAlign: 'middle' }}
                  />
                </>
              )}
            </button>

          </form>

          <p className="login-register-link">
            New to Angan?{' '}
            <Link to="/register">
              Create an Account
            </Link>
          </p>

        </div>
      </section>

    </div>
  );
}

export default Login;
