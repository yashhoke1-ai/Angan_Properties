
import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import './ResetPassword.css';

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
    <div className="reset-password-page">

      <section className="reset-password-visual">
        <div className="reset-password-visual-content">
          <span className="reset-password-visual-eyebrow">
            ANGAN PROPERTIES
          </span>

          <h2>A fresh start begins with a secure account.</h2>

          <p>
            Protect your account and continue discovering properties
            and meaningful connections with Angan.
          </p>
        </div>
      </section>

      <section className="reset-password-form-side">
        <div className="reset-password-form-container">

          <span className="reset-password-eyebrow">
            <ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: '7px' }} />
            ACCOUNT SECURITY
          </span>

          <h1>Reset Your Password</h1>

          <p className="reset-password-description">
            Create a new password for your Angan Properties account.
            Enter it below and confirm it to continue.
          </p>

          <form className="reset-password-form" onSubmit={handleSubmit}>

            <div className="reset-password-field">
              <label htmlFor="new-password">New Password</label>

              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter your new password"
                autoComplete="new-password"
                required
                minLength={8}
              />
            </div>

            <div className="reset-password-field">
              <label htmlFor="confirm-password">Confirm New Password</label>

              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your new password"
                autoComplete="new-password"
                required
                minLength={8}
              />
            </div>

            {message && (
              <div className="reset-password-message">
                {message}
              </div>
            )}

            {error && (
              <div className="reset-password-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="reset-password-submit"
              disabled={loading}
            >
              {loading ? (
                'Resetting Password...'
              ) : (
                <>
                  Reset Password
                  <ArrowRight
                    size={17}
                    style={{ marginLeft: '9px', verticalAlign: 'middle' }}
                  />
                </>
              )}
            </button>

          </form>

          <p className="reset-password-login-link">
            Remember your password? <Link to="/login">Back to Login</Link>
          </p>

        </div>
      </section>

    </div>
  );
}

export default ResetPassword;
