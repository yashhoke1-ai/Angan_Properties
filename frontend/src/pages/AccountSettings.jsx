
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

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

  if (loading) {
    return <p style={{ padding: '30px' }}>Loading account settings...</p>;
  }

  return (
    <div style={containerStyle}>
      <h2>Account Settings</h2>

      <p>Update your personal account information.</p>

      {message && (
        <p style={{ color: 'green' }}>{message}</p>
      )}

      {error && (
        <p style={{ color: 'red' }}>{error}</p>
      )}

      <form onSubmit={handleSubmit}>
        <div style={fieldStyle}>
          <label>Username</label>
          <input
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Phone Number</label>
          <input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Address</label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            rows="3"
            style={inputStyle}
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      <hr style={{ margin: '30px 0' }} />

      <h3>Change Password</h3>

      <p>Update your password to keep your account secure.</p>

      {passwordMessage && (
        <p style={{ color: 'green' }}>{passwordMessage}</p>
      )}

      {passwordError && (
        <p style={{ color: 'red' }}>{passwordError}</p>
      )}

      <form onSubmit={handlePasswordSubmit}>
        <div style={fieldStyle}>
          <label>Current Password</label>
          <input
            type="password"
            name="current_password"
            value={passwordData.current_password}
            onChange={handlePasswordChange}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>New Password</label>
          <input
            type="password"
            name="new_password"
            value={passwordData.new_password}
            onChange={handlePasswordChange}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label>Confirm New Password</label>
          <input
            type="password"
            name="confirm_password"
            value={passwordData.confirm_password}
            onChange={handlePasswordChange}
            required
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={changingPassword}
        >
          {changingPassword ? 'Changing Password...' : 'Change Password'}
        </button>
      </form>

      <p style={{ marginTop: '25px' }}>
        <Link to="/customer-dashboard">
          Back to Dashboard
        </Link>
      </p>
    </div>
  );
}

const containerStyle = {
  maxWidth: '650px',
  margin: '40px auto',
  padding: '25px',
  background: '#fff',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
};

const fieldStyle = {
  marginBottom: '15px',
};

const inputStyle = {
  display: 'block',
  width: '100%',
  padding: '10px',
  marginTop: '6px',
  border: '1px solid #ccc',
  borderRadius: '5px',
  boxSizing: 'border-box',
};

export default AccountSettings;
