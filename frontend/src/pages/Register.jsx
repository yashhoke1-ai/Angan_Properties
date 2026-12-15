
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api, { getCsrfToken } from '../services/api';
import './Register.css';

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
        <div className="register-page">

            {/* EDITORIAL IMAGE SECTION */}
            <section className="register-visual">
                <div className="register-visual-content">
                    <span className="register-visual-eyebrow">
                        DISCOVER ANGAN
                    </span>

                    <h2>
                        Every great
                        <br />
                        journey starts
                        <br />
                        somewhere.
                    </h2>

                    <p>
                        Create your account and discover a better way
                        to explore properties, connect with people
                        and find your next place.
                    </p>
                </div>
            </section>

            {/* REGISTRATION FORM */}
            <section className="register-form-side">
                <div className="register-form-container">

                    <span className="register-form-eyebrow">
                        JOIN OUR COMMUNITY
                    </span>

                    <h1>Create Your Account</h1>

                    <p className="register-form-description">
                        Join Angan Properties and begin your property journey.
                    </p>

                    <form
                        className="register-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="register-field">
                            <label htmlFor="register-username">
                                Username
                            </label>

                            <input
                                id="register-username"
                                type="text"
                                name="username"
                                placeholder="Choose a username"
                                value={formData.username}
                                onChange={handleChange}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <div className="register-field">
                            <label htmlFor="register-email">
                                Email Address
                            </label>

                            <input
                                id="register-email"
                                type="email"
                                name="email"
                                placeholder="Enter your email address"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="register-field">
                            <label htmlFor="register-phone">
                                Phone Number
                            </label>

                            <input
                                id="register-phone"
                                type="tel"
                                name="phone"
                                placeholder="Enter your phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                autoComplete="tel"
                            />
                        </div>

                        <div className="register-field">
                            <label htmlFor="register-address">
                                Address
                            </label>

                            <textarea
                                id="register-address"
                                name="address"
                                placeholder="Enter your address"
                                value={formData.address}
                                onChange={handleChange}
                                autoComplete="street-address"
                            />
                        </div>

                        <div className="register-field">
                            <label htmlFor="register-password">
                                Password
                            </label>

                            <input
                                id="register-password"
                                type="password"
                                name="password"
                                placeholder="Minimum 8 characters"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                                minLength={8}
                            />
                        </div>

                        {error && (
                            <div className="register-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="register-submit"
                            disabled={loading}
                        >
                            {loading ? (
                                'Creating Account...'
                            ) : (
                                <>
                                    Create Account
                                    <ArrowRight
                                        size={17}
                                        style={{
                                            marginLeft: '9px',
                                            verticalAlign: 'middle',
                                        }}
                                    />
                                </>
                            )}
                        </button>

                    </form>

                    <p className="register-login-link">
                        Already have an account?{' '}
                        <button
                            type="button"
                            onClick={() => navigate('/login')}
                        >
                            Sign In
                        </button>
                    </p>

                </div>
            </section>

        </div>
    );
}

export default Register;
