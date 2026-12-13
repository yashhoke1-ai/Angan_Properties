
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage('');
      setError('');

      const response = await api.post('accounts/password-reset/', {
        email,
      });

      setMessage(response.data.message);

    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to process your request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '60px 0', maxWidth: '450px' }}>
      <h1>Forgot Password?</h1>

      <p style={{ margin: '10px 0 25px' }}>
        Enter your registered email address and we will send you a
        password reset link.
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <label>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your registered email"
            required
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '8px',
            }}
          />
        </div>

        {message && (
          <p style={{ color: 'green', marginBottom: '15px' }}>
            {message}
          </p>
        )}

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
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <p style={{ marginTop: '20px', textAlign: 'center' }}>
        <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ForgotPassword;

