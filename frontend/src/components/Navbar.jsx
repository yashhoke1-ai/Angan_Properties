
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Home,
    UserRound,
    ChevronDown,
    LayoutDashboard,
    Building2,
    MessageSquare,
    LogOut,
    Camera,
    Bell
} from 'lucide-react';
import api from '../services/api';

function Navbar({ user, setUser }) {
    const navigate = useNavigate();
    const location = useLocation();

    const [menuOpen, setMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [uploading, setUploading] = useState(false);

    const fileInputRef = useRef(null);

    // FETCH NOTIFICATIONS
    useEffect(() => {
        if (!user?.id) {
            setNotifications([]);
            setUnreadCount(0);
            return;
        }

        let isMounted = true;

        const fetchNotifications = async () => {
            try {
                const response = await api.get('bookings/notifications/');

                if (isMounted) {
                    setNotifications(response.data.notifications || []);
                    setUnreadCount(response.data.unread_count || 0);
                }
            } catch (error) {
                console.error('Notification fetch error:', error);
            }
        };

        fetchNotifications();

        const interval = setInterval(fetchNotifications, 30000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [user?.id]);

    const firstName = user?.first_name || '';
    const lastName = user?.last_name || '';

    const displayName =
        user?.full_name ||
        `${firstName} ${lastName}`.trim() ||
        user?.username ||
        user?.email ||
        'My Account';

    const profilePhoto =
        user?.profile_photo ||
        user?.profile_image ||
        user?.avatar ||
        null;

    // MARK ONE NOTIFICATION AS READ
    const handleMarkRead = async (notificationId) => {
        try {
            await api.patch(
                `bookings/notifications/${notificationId}/read/`
            );

            setNotifications(previous =>
                previous.map(notification =>
                    notification.id === notificationId
                        ? { ...notification, is_read: true }
                        : notification
                )
            );

            setUnreadCount(previous => Math.max(0, previous - 1));
        } catch (error) {
            console.error('Mark notification read error:', error);
        }
    };

    // MARK ALL NOTIFICATIONS AS READ
    const handleMarkAllRead = async () => {
        try {
            await api.patch('bookings/notifications/mark-all-read/');

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    is_read: true
                }))
            );

            setUnreadCount(0);
        } catch (error) {
            console.error('Mark all notifications read error:', error);
        }
    };

    // LOGOUT
    const handleLogout = async () => {
        try {
            await api.post('accounts/logout/');
            setUser(null);
            setMenuOpen(false);
            setNotificationsOpen(false);
            navigate('/');
            alert('Logged out successfully!');
        } catch (err) {
            console.error('Logout error:', err);
            alert('Unable to log out. Please try again.');
        }
    };

    // PROFILE PHOTO UPLOAD
    const handlePhotoUpload = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image.');
            event.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Image size must be less than 5 MB.');
            event.target.value = '';
            return;
        }

        const formData = new FormData();
        formData.append('profile_photo', file);

        try {
            setUploading(true);

            const response = await api.post(
                'accounts/profile-photo/',
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );

            setUser(previousUser => ({
                ...previousUser,
                profile_photo: response.data.profile_photo
            }));

            alert('Profile photo updated successfully!');
        } catch (error) {
            console.error('Profile photo upload error:', error);

            alert(
                error.response?.data?.profile_photo?.[0] ||
                error.response?.data?.detail ||
                'Unable to upload profile photo. Please try again.'
            );
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    };

    // SCROLL TO HOMEPAGE SECTION
    const scrollToSection = (sectionId) => {
        setMenuOpen(false);

        if (location.pathname !== '/') {
            navigate(`/#${sectionId}`);
            return;
        }

        document.getElementById(sectionId)?.scrollIntoView({
            behavior: 'smooth'
        });
    };

    // CUSTOMER DASHBOARD ROUTING
    const dashboardPath =
        user?.role === 'admin'
            ? '/admin-dashboard'
            : '/customer-dashboard';

    const formatNotificationDate = (date) => {
        return new Date(date).toLocaleString();
    };

    return (
        <nav className="navbar">
            <div className="container nav-content">

                {/* LOGO */}
                <Link to="/" className="logo">
                    <Home size={27} />
                    <span>
                        Angan
                        <span className="logo-light"> Properties</span>
                    </span>
                </Link>

                {/* NAVIGATION LINKS */}
                <div className="nav-links">
                    <Link to="/">Home</Link>

                    <button
                        type="button"
                        onClick={() => scrollToSection('properties')}
                    >
                        Properties
                    </button>

                    <button
                        type="button"
                        onClick={() => scrollToSection('about')}
                    >
                        About Us
                    </button>

                    <button
                        type="button"
                        onClick={() => scrollToSection('contact')}
                    >
                        Contact
                    </button>
                </div>

                {/* POST PROPERTY */}
                {user?.role !== 'admin' && (
                    <button
                        className="post-property-btn"
                        onClick={() => navigate(user ? '/add-property' : '/login')}
                    >
                        + Post Property
                    </button>
                )}

                {/* ACCOUNT SECTION */}
                <div className="nav-buttons">

                    {!user ? (
                        <>
                            <button
                                className="login-btn"
                                onClick={() => navigate('/login')}
                            >
                                Login
                            </button>

                            <button
                                className="register-btn"
                                onClick={() => navigate('/register')}
                            >
                                Register
                            </button>
                        </>
                    ) : (
                        <>

                            {/* NOTIFICATION BELL */}
                            <div style={{ position: 'relative' }}>
                                <button
                                    type="button"
                                    aria-label="Notifications"
                                    onClick={() => {
                                        setNotificationsOpen(!notificationsOpen);
                                        setMenuOpen(false);
                                    }}
                                    style={{
                                        position: 'relative',
                                        border: '1px solid #e2e8f0',
                                        background: 'white',
                                        borderRadius: '50%',
                                        width: '42px',
                                        height: '42px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        color: '#334155'
                                    }}
                                >
                                    <Bell size={21} />

                                    {unreadCount > 0 && (
                                        <span style={{
                                            position: 'absolute',
                                            top: '-5px',
                                            right: '-5px',
                                            background: '#dc2626',
                                            color: 'white',
                                            borderRadius: '20px',
                                            minWidth: '19px',
                                            height: '19px',
                                            padding: '0 4px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '11px',
                                            fontWeight: '700'
                                        }}>
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {/* NOTIFICATION DROPDOWN */}
                                {notificationsOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '52px',
                                        right: 0,
                                        width: '340px',
                                        maxWidth: '90vw',
                                        background: 'white',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '12px',
                                        boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
                                        zIndex: 1100,
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '14px',
                                            borderBottom: '1px solid #e2e8f0'
                                        }}>
                                            <strong style={{
                                                fontSize: '16px',
                                                color: '#1e293b'
                                            }}>
                                                Notifications
                                            </strong>

                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllRead}
                                                    style={{
                                                        border: 'none',
                                                        background: 'none',
                                                        color: '#315f9f',
                                                        cursor: 'pointer',
                                                        fontSize: '12px',
                                                        fontWeight: '600'
                                                    }}
                                                >
                                                    Mark all as read
                                                </button>
                                            )}
                                        </div>

                                        <div style={{
                                            maxHeight: '380px',
                                            overflowY: 'auto'
                                        }}>
                                            {notifications.length === 0 ? (
                                                <div style={{
                                                    padding: '30px 15px',
                                                    textAlign: 'center',
                                                    color: '#64748b',
                                                    fontSize: '14px'
                                                }}>
                                                    <Bell
                                                        size={28}
                                                        style={{
                                                            marginBottom: '8px',
                                                            color: '#94a3b8'
                                                        }}
                                                    />
                                                    <p>No notifications yet.</p>
                                                </div>
                                            ) : (
                                                notifications.map(notification => (
                                                    <div
                                                        key={notification.id}
                                                        style={{
                                                            padding: '13px',
                                                            borderBottom: '1px solid #f1f5f9',
                                                            background: notification.is_read
                                                                ? 'white'
                                                                : '#eff6ff',
                                                            cursor: notification.is_read
                                                                ? 'default'
                                                                : 'pointer'
                                                        }}
                                                        onClick={() => {
                                                            if (!notification.is_read) {
                                                                handleMarkRead(notification.id);
                                                            }
                                                        }}
                                                    >
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            gap: '8px'
                                                        }}>
                                                            <strong style={{
                                                                fontSize: '13px',
                                                                color: '#1e293b'
                                                            }}>
                                                                {notification.title}
                                                            </strong>

                                                            {!notification.is_read && (
                                                                <span style={{
                                                                    width: '8px',
                                                                    height: '8px',
                                                                    minWidth: '8px',
                                                                    borderRadius: '50%',
                                                                    background: '#2563eb',
                                                                    marginTop: '4px'
                                                                }} />
                                                            )}
                                                        </div>

                                                        <p style={{
                                                            fontSize: '12px',
                                                            color: '#475569',
                                                            margin: '6px 0'
                                                        }}>
                                                            {notification.message}
                                                        </p>

                                                        <span style={{
                                                            fontSize: '10px',
                                                            color: '#94a3b8'
                                                        }}>
                                                            {formatNotificationDate(notification.created_at)}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* PROFILE DROPDOWN */}
                            <div style={{ position: 'relative' }}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMenuOpen(!menuOpen);
                                        setNotificationsOpen(false);
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '9px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '30px',
                                        padding: '6px 12px 6px 6px',
                                        background: 'white',
                                        cursor: 'pointer',
                                        color: '#1e293b'
                                    }}
                                >
                                    {profilePhoto ? (
                                        <img
                                            src={profilePhoto}
                                            loading="lazy"
                                            decoding="async"
                                            alt="Profile"
                                            style={{
                                                width: '38px',
                                                height: '38px',
                                                borderRadius: '50%',
                                                objectFit: 'cover'
                                            }}
                                        />
                                    ) : (
                                        <span style={{
                                            width: '38px',
                                            height: '38px',
                                            borderRadius: '50%',
                                            background: '#dbeafe',
                                            color: '#315f9f',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            <UserRound size={22} />
                                        </span>
                                    )}

                                    <span style={{
                                        fontWeight: '600',
                                        maxWidth: '130px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {displayName}
                                    </span>

                                    <ChevronDown size={17} />
                                </button>

                                {menuOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '52px',
                                        right: 0,
                                        width: '230px',
                                        background: 'white',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '10px',
                                        boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
                                        padding: '10px',
                                        zIndex: 1000
                                    }}>
                                        <div style={{
                                            padding: '10px',
                                            borderBottom: '1px solid #e2e8f0',
                                            marginBottom: '8px'
                                        }}>
                                            <strong>{displayName}</strong>

                                            <p style={{
                                                color: '#64748b',
                                                fontSize: '12px',
                                                marginTop: '4px'
                                            }}>
                                                {user.email || user.username || 'Logged in'}
                                            </p>
                                        </div>

                                        <input
                                            type="file"
                                            accept="image/*"
                                            ref={fileInputRef}
                                            onChange={handlePhotoUpload}
                                            style={{ display: 'none' }}
                                        />

                                        <button
                                            type="button"
                                            disabled={uploading}
                                            onClick={() => fileInputRef.current?.click()}
                                            style={{
                                                ...menuItemStyle,
                                                color: '#315f9f',
                                                opacity: uploading ? 0.6 : 1
                                            }}
                                        >
                                            <Camera size={17} />
                                            {uploading
                                                ? 'Uploading...'
                                                : profilePhoto
                                                    ? 'Change Profile Photo'
                                                    : 'Upload Profile Photo'}
                                        </button>

                                        <button
                                            onClick={() => {
                                                navigate(dashboardPath);
                                                setMenuOpen(false);
                                            }}
                                            style={menuItemStyle}
                                        >
                                            <LayoutDashboard size={17} />
                                            My Dashboard
                                        </button>

                                        {user?.role !== 'admin' && (
                                            <>
                                                <button
                                                    onClick={() => {
                                                        navigate('/customer-dashboard');
                                                        setMenuOpen(false);
                                                    }}
                                                    style={menuItemStyle}
                                                >
                                                    <Building2 size={17} />
                                                    My Properties
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        navigate('/customer-dashboard');
                                                        setMenuOpen(false);
                                                    }}
                                                    style={menuItemStyle}
                                                >
                                                    <MessageSquare size={17} />
                                                    My Property Enquiries
                                                </button>
                                            </>
                                        )}



                                        <button
                                            onClick={() => {
                                                navigate('/account-settings');
                                                setMenuOpen(false);
                                            }}
                                            style={menuItemStyle}
                                        >
                                            <UserRound size={17} />
                                            Account Settings
                                        </button>


                                        <button
                                            onClick={handleLogout}
                                            style={{
                                                ...menuItemStyle,
                                                color: '#dc2626',
                                                borderTop: '1px solid #e2e8f0',
                                                marginTop: '6px',
                                                paddingTop: '12px'
                                            }}
                                        >
                                            <LogOut size={17} />
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}

const menuItemStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    border: 'none',
    background: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '14px',
    color: '#334155'
};

export default Navbar;
