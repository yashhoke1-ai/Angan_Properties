
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  ShieldCheck,
  LockKeyhole,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import api from '../services/api';
import './AccountSettings.css';

function AccountSettings() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    address: '',
  });

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // DELETE ACCOUNT STATE
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.get('accounts/account-settings/');
        setFormData(response.data);
      } catch (err) {
        setError('Unable to load account settings.');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage('');
    setError('');

    try {
      const response = await api.put(
        'accounts/account-settings/',
        formData
      );

      setFormData({
        username: response.data.username,
        email: response.data.email,
        phone: response.data.phone,
        address: response.data.address,
      });

      setMessage(response.data.message);
    } catch (err) {
      const data = err.response?.data;

      if (data && typeof data === 'object') {
        setError(Object.values(data).flat().join(' '));
      } else {
        setError('Unable to update account settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setChangingPassword(true);
    setPasswordMessage('');
    setPasswordError('');

    try {
      const response = await api.post(
        'accounts/change-password/',
        passwordData
      );

      setPasswordMessage(response.data.message);

      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });

      setTimeout(() => {
        navigate('/login');
      }, 2500);

    } catch (err) {
      const data = err.response?.data;

      if (data && typeof data === 'object') {
        setPasswordError(
          Object.values(data).flat().join(' ')
        );
      } else {
        setPasswordError('Unable to change password.');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  // DELETE ACCOUNT
  const handleDeleteAccount = async (e) => {
    e.preventDefault();

    setDeletingAccount(true);
    setDeleteError('');

    try {
      await api.post('accounts/delete-account/', {
        current_password: deletePassword,
      });

      setShowDeleteDialog(false);
      setDeletePassword('');

      // Refresh authentication state after account deletion.
      navigate('/login', { replace: true });
      window.location.reload();

    } catch (err) {
      const data = err.response?.data;

      if (data && typeof data === 'object') {
        setDeleteError(
          Object.values(data).flat().join(' ')
        );
      } else {
        setDeleteError(
          'Unable to delete your account. Please try again.'
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const closeDeleteDialog = () => {
    if (deletingAccount) return;

    setShowDeleteDialog(false);
    setDeletePassword('');
    setDeleteError('');
  };

  if (loading) {
    return (
      <div className="account-settings-page">
        <div className="account-settings-container">
          <div className="account-settings-loading">
            Loading account settings...
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="account-settings-page">
      <div className="account-settings-container">

        <Link
          to="/customer-dashboard"
          className="account-settings-back"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* PAGE HEADER */}
        <header className="account-settings-header">
          <span className="account-settings-eyebrow">
            YOUR PERSONAL SPACE
          </span>

          <h1>Account Settings</h1>

          <p>
            Manage your personal information and keep your
            Angan Properties account secure.
          </p>
        </header>

        {/* PERSONAL INFORMATION */}
        <section className="account-settings-card">
          <div className="account-settings-card-heading">
            <h2>Personal Information</h2>
            <p>
              Keep your contact details up to date.
            </p>
          </div>

          {message && (
            <div
              className="account-settings-message account-settings-success"
              role="status"
            >
              {message}
            </div>
          )}

          {error && (
            <div
              className="account-settings-message account-settings-error"
              role="alert"
            >
              {error}
            </div>
          )}

          <form
            className="account-settings-form"
            onSubmit={handleSubmit}
          >
            <div className="account-settings-field">
              <label htmlFor="settings-username">
                Username
              </label>

              <input
                id="settings-username"
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                autoComplete="username"
              />
            </div>

            <div className="account-settings-field">
              <label htmlFor="settings-email">
                Email Address
              </label>

              <input
                id="settings-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            </div>

            <div className="account-settings-field">
              <label htmlFor="settings-phone">
                Phone Number
              </label>

              <input
                id="settings-phone"
                type="tel"
                name="phone"
                value={formData.phone || ''}
                onChange={handleChange}
                autoComplete="tel"
              />
            </div>

            <div className="account-settings-field">
              <label htmlFor="settings-address">
                Address
              </label>

              <textarea
                id="settings-address"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                rows={3}
                autoComplete="street-address"
              />
            </div>

            <button
              type="submit"
              className="account-settings-primary-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* PASSWORD SECURITY */}
        <section className="account-settings-card">
          <div className="account-settings-card-heading">
            <h2>Change Password</h2>
            <p>
              Update your password regularly to help protect
              your account.
            </p>
          </div>

          {passwordMessage && (
            <div
              className="account-settings-message account-settings-success"
              role="status"
            >
              {passwordMessage}
            </div>
          )}

          {passwordError && (
            <div
              className="account-settings-message account-settings-error"
              role="alert"
            >
              {passwordError}
            </div>
          )}

          <form
            className="account-settings-form"
            onSubmit={handlePasswordSubmit}
          >
            <div className="account-settings-field">
              <label htmlFor="current-password">
                Current Password
              </label>

              <input
                id="current-password"
                type="password"
                name="current_password"
                value={passwordData.current_password}
                onChange={handlePasswordChange}
                required
                autoComplete="current-password"
              />
            </div>

            <div className="account-settings-field">
              <label htmlFor="new-password">
                New Password
              </label>

              <input
                id="new-password"
                type="password"
                name="new_password"
                value={passwordData.new_password}
                onChange={handlePasswordChange}
                required
                autoComplete="new-password"
              />
            </div>

            <div className="account-settings-field">
              <label htmlFor="confirm-password">
                Confirm New Password
              </label>

              <input
                id="confirm-password"
                type="password"
                name="confirm_password"
                value={passwordData.confirm_password}
                onChange={handlePasswordChange}
                required
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              className="account-settings-primary-button"
              disabled={changingPassword}
            >
              <LockKeyhole size={17} />
              {changingPassword
                ? 'Changing Password...'
                : 'Change Password'}
            </button>
          </form>

          <div className="account-settings-security-note">
            <ShieldCheck size={20} />
            <span>
              Your password helps protect your personal information
              and property activities on Angan Properties.
            </span>
          </div>
        </section>

        {/* DANGER ZONE */}
        <section className="account-settings-card account-settings-danger-zone">
          <div className="account-settings-card-heading">
            <h2>Delete Account</h2>
            <p>
              Permanently remove your Angan Properties account.
            </p>
          </div>

          <div className="account-settings-danger-content">
            <div className="account-settings-danger-warning">
              <AlertTriangle size={21} />

              <p>
                Deleting your account is permanent. Your profile,
                properties, enquiries, messages, favourites and
                related account information will also be deleted.
              </p>
            </div>

            <button
              type="button"
              className="account-settings-delete-button"
              onClick={() => {
                setDeleteError('');
                setShowDeleteDialog(true);
              }}
            >
              <Trash2 size={17} />
              Delete My Account
            </button>
          </div>
        </section>

        <Link
          to="/customer-dashboard"
          className="account-settings-dashboard-link"
        >
          <ArrowLeft size={16} />
          Return to Customer Dashboard
        </Link>

      </div>

      {/* DELETE CONFIRMATION DIALOG */}
      {showDeleteDialog && (
        <div
          className="account-delete-overlay"
          onClick={closeDeleteDialog}
        >
          <div
            className="account-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="account-delete-close"
              onClick={closeDeleteDialog}
              disabled={deletingAccount}
              aria-label="Close dialog"
            >
              <X size={20} />
            </button>

            <div className="account-delete-icon">
              <Trash2 size={27} />
            </div>

            <h2 id="delete-dialog-title">
              Permanently Delete Account?
            </h2>

            <p>
              This action cannot be undone. Your account and
              associated property activities will be permanently
              deleted.
            </p>

            <form onSubmit={handleDeleteAccount}>
              <div className="account-settings-field">
                <label htmlFor="delete-account-password">
                  Enter Your Current Password
                </label>

                <input
                  id="delete-account-password"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Current password"
                />
              </div>

              {deleteError && (
                <div
                  className="account-settings-message account-settings-error"
                  role="alert"
                >
                  {deleteError}
                </div>
              )}

              <div className="account-delete-actions">
                <button
                  type="button"
                  className="account-delete-cancel"
                  onClick={closeDeleteDialog}
                  disabled={deletingAccount}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="account-settings-delete-button"
                  disabled={deletingAccount}
                >
                  <Trash2 size={16} />
                  {deletingAccount
                    ? 'Deleting Account...'
                    : 'Permanently Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default AccountSettings;
