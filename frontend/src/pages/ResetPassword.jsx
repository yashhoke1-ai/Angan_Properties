
import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

function ResetPassword() {
  const { uid, token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      const response = await api.post(
        'accounts/password-reset-confirm/',
        {
          uid,
          token,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }
      );

      setMessage(response.data.message);

      setTimeout(() => {
        navigate('/login');
      }, 2500);

    } catch (err) {
      const responseError = err.response?.data?.error;

      setError(
        Array.isArray(responseError)
          ? responseError.join(' ')
          : responseError || 'Unable to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '60px 0', maxWidth: '450px' }}>
      <h1>Reset Your Password</h1>

      <p style={{ margin: '10px 0 25px' }}>
        Enter your new password below.
      </p>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '20px' }}>
          <label>New Password</label>

          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
            required
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '8px',
            }}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label>Confirm New Password</label>

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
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
          {loading ? 'Resetting Password...' : 'Reset Password'}
        </button>
      </form>

      <p style={{ marginTop: '20px', textAlign: 'center' }}>
        <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ResetPassword;
