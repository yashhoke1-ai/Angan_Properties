
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getCsrfToken } from '../services/api';

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        phone: '',
        address: '',
        password: '',
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await getCsrfToken();

            await api.post('accounts/register/', formData);

            alert('Registration successful! Please log in.');
            navigate('/login');
        } catch (err) {
            console.error('Registration error:', err);

            const data = err.response?.data;

            if (data && typeof data === 'object') {
                const messages = Object.entries(data)
                    .map(([field, errors]) =>
                        `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`
                    )
                    .join('\n');

                setError(messages || 'Registration failed.');
            } else {
                setError('Unable to register. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <h2>Create Your Account</h2>
                <p>Join Angan Properties and find your perfect property.</p>

                {error && <p style={{ color: 'red' }}>{error}</p>}

                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        name="username"
                        placeholder="Username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="email"
                        name="email"
                        placeholder="Email Address"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="text"
                        name="phone"
                        placeholder="Phone Number"
                        value={formData.phone}
                        onChange={handleChange}
                    />

                    <textarea
                        name="address"
                        placeholder="Your Address"
                        value={formData.address}
                        onChange={handleChange}
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password (minimum 8 characters)"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? 'Creating Account...' : 'Register'}
                    </button>
                </form>

                <p>
                    Already have an account?{' '}
                    <span
                        onClick={() => navigate('/login')}
                        style={{ color: '#2563eb', cursor: 'pointer' }}
                    >
                        Login
                    </span>
                </p>
            </div>
        </div>
    );
}

export default Register;
