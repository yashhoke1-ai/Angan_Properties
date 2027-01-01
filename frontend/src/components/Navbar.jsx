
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
    Bell,
    Menu,
    X,
    Plus,
    ArrowRight,
    Trash2
} from 'lucide-react';

import api from '../services/api';
import './Navbar.css';

function Navbar({ user, setUser }) {
    const navigate = useNavigate();
    const location = useLocation();

    const [menuOpen, setMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

    const dashboardPath =
        user?.role === 'admin'
            ? '/admin-dashboard'
            : '/customer-dashboard';

    // CLOSE ALL MENUS
    const closeMenus = () => {
        setMenuOpen(false);
        setNotificationsOpen(false);
        setMobileMenuOpen(false);
    };

    // OPEN PROFILE PHOTO SELECTOR
    const openPhotoSelector = () => {
        fileInputRef.current?.click();
    };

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
            closeMenus();
            navigate('/');
            alert('Logged out successfully!');
        } catch (error) {
            console.error('Logout error:', error);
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


    const handleDeleteProfilePhoto = async () => {
        if (!profilePhoto) {
            alert('No profile photo to delete.');
            return;
        }

        const confirmed = window.confirm(
            'Are you sure you want to delete your profile photo?'
        );

        if (!confirmed) return;

        try {
            setUploading(true);

            const response = await api.delete('accounts/profile-photo/');

            setUser(previousUser => ({
                ...previousUser,
                profile_photo: null,
                profile_image: null,
                avatar: null
            }));

            alert(
                response.data.message ||
                'Profile photo deleted successfully!'
            );

        } catch (error) {
            console.error('Profile photo deletion error:', error);

            alert(
                error.response?.data?.error ||
                'Unable to delete profile photo. Please try again.'
            );

        } finally {
            setUploading(false);
        }
    };


    // SCROLL TO HOMEPAGE SECTION
    const scrollToSection = (sectionId) => {
        closeMenus();

        if (location.pathname !== '/') {
            navigate(`/#${sectionId}`);
            return;
        }

        document.getElementById(sectionId)?.scrollIntoView({
            behavior: 'smooth'
        });
    };

    const formatNotificationDate = (date) => {
        if (!date) return '';

        return new Date(date).toLocaleString();
    };

    const navigateTo = (path) => {
        closeMenus();
        navigate(path);
    };

    return (
        <header className="angan-header">
            <nav className="navbar navbar-floating">

                <div className="container nav-content">

                    {/* BRAND LOGO */}
                    <Link
                        to="/"
                        className="logo"
                        onClick={closeMenus}
                        aria-label="Angan Properties home"
                    >
                        <span className="logo-mark">
                            <Home size={22} strokeWidth={1.8} />
                        </span>

                        <span className="logo-name">
                            <span className="logo-main">Angan</span>
                            <span className="logo-light">Properties</span>
                        </span>
                    </Link>

                    {/* DESKTOP NAVIGATION */}
                    <div className="nav-links">
                        <Link
                            to="/"
                            className={location.pathname === '/' ? 'nav-link active' : 'nav-link'}
                        >
                            Home
                        </Link>

                        <button
                            type="button"
                            className="nav-link"
                            onClick={() => scrollToSection('properties')}
                        >
                            Properties
                        </button>

                        <button
                            type="button"
                            className="nav-link"
                            onClick={() => scrollToSection('about')}
                        >
                            About Us
                        </button>

                        <button
                            type="button"
                            className="nav-link"
                            onClick={() => scrollToSection('contact')}
                        >
                            Contact
                        </button>
                    </div>

                    {/* DESKTOP ACTIONS */}
                    <div className="nav-actions">

                        {user?.role !== 'admin' && (
                            <button
                                type="button"
                                className="post-property-btn"
                                onClick={() => navigateTo(user ? '/add-property' : '/login')}
                            >
                                <Plus size={17} />
                                <span>Post Property</span>
                            </button>
                        )}

                        {!user ? (
                            <div className="guest-actions">
                                <button
                                    type="button"
                                    className="login-btn"
                                    onClick={() => navigateTo('/login')}
                                >
                                    Login
                                </button>

                                <button
                                    type="button"
                                    className="register-btn"
                                    onClick={() => navigateTo('/register')}
                                >
                                    Get Started
                                    <ArrowRight size={15} />
                                </button>
                            </div>
                        ) : (
                            <div className="account-actions">

                                {/* NOTIFICATIONS */}
                                <div className="nav-dropdown-wrapper">
                                    <button
                                        type="button"
                                        className={`notification-btn ${notificationsOpen ? 'selected' : ''}`}
                                        aria-label="Notifications"
                                        aria-expanded={notificationsOpen}
                                        onClick={() => {
                                            setNotificationsOpen(!notificationsOpen);
                                            setMenuOpen(false);
                                        }}
                                    >
                                        <Bell size={20} />

                                        {unreadCount > 0 && (
                                            <span className="notification-count">
                                                {unreadCount > 99 ? '99+' : unreadCount}
                                            </span>
                                        )}
                                    </button>

                                    {notificationsOpen && (
                                        <div className="notification-dropdown">

                                            <div className="dropdown-heading">
                                                <div>
                                                    <h3>Notifications</h3>
                                                    <p>
                                                        {unreadCount > 0
                                                            ? `${unreadCount} unread notifications`
                                                            : 'You are all caught up'}
                                                    </p>
                                                </div>

                                                {unreadCount > 0 && (
                                                    <button
                                                        type="button"
                                                        className="mark-all-btn"
                                                        onClick={handleMarkAllRead}
                                                    >
                                                        Mark all read
                                                    </button>
                                                )}
                                            </div>

                                            <div className="notification-list">
                                                {notifications.length === 0 ? (
                                                    <div className="notification-empty">
                                                        <Bell size={27} />
                                                        <p>No notifications yet.</p>
                                                    </div>
                                                ) : (
                                                    notifications.map(notification => (
                                                        <div
                                                            key={notification.id}
                                                            className={`notification-item ${notification.is_read ? '' : 'unread'}`}
                                                            onClick={() => {
                                                                if (!notification.is_read) {
                                                                    handleMarkRead(notification.id);
                                                                }
                                                            }}
                                                        >
                                                            <div className="notification-item-top">
                                                                <strong>{notification.title}</strong>

                                                                {!notification.is_read && (
                                                                    <span className="notification-dot" />
                                                                )}
                                                            </div>

                                                            <p>{notification.message}</p>

                                                            <span className="notification-date">
                                                                {formatNotificationDate(notification.created_at)}
                                                            </span>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* CUSTOMER PROFILE */}
                                <div className="nav-dropdown-wrapper">
                                    <button
                                        type="button"
                                        className={`profile-trigger ${menuOpen ? 'selected' : ''}`}
                                        aria-expanded={menuOpen}
                                        onClick={() => {
                                            setMenuOpen(!menuOpen);
                                            setNotificationsOpen(false);
                                        }}
                                    >
                                        {profilePhoto ? (
                                            <img
                                                src={profilePhoto}
                                                loading="lazy"
                                                decoding="async"
                                                alt="Profile"
                                                className="profile-avatar"
                                            />
                                        ) : (
                                            <span className="profile-avatar profile-avatar-placeholder">
                                                <UserRound size={20} />
                                            </span>
                                        )}

                                        <span className="profile-trigger-name">
                                            {displayName}
                                        </span>

                                        <ChevronDown
                                            size={16}
                                            className={menuOpen ? 'chevron-rotated' : ''}
                                        />
                                    </button>

                                    {menuOpen && (
                                        <div className="profile-dropdown">

                                            <div className="profile-dropdown-heading">
                                                <strong>{displayName}</strong>
                                                <span>
                                                    {user.email || user.username || 'Logged in'}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={uploading}
                                                className="dropdown-menu-item upload-menu-item"
                                                onClick={openPhotoSelector}
                                            >
                                                <Camera size={17} />
                                                {uploading
                                                    ? 'Uploading...'
                                                    : profilePhoto
                                                        ? 'Change Profile Photo'
                                                        : 'Upload Profile Photo'}
                                            </button>

                                            {profilePhoto && (
                                                <button
                                                    type="button"
                                                    disabled={uploading}
                                                    className="dropdown-menu-item delete-photo-menu-item"
                                                    onClick={handleDeleteProfilePhoto}
                                                >
                                                    <Trash2 size={17} />
                                                    Delete Profile Photo
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                className="dropdown-menu-item"
                                                onClick={() => navigateTo(dashboardPath)}
                                            >
                                                <LayoutDashboard size={17} />
                                                My Dashboard
                                            </button>

                                            {user?.role !== 'admin' && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="dropdown-menu-item"
                                                        onClick={() => navigateTo('/customer-dashboard')}
                                                    >
                                                        <Building2 size={17} />
                                                        My Properties
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="dropdown-menu-item"
                                                        onClick={() => navigateTo('/customer-dashboard')}
                                                    >
                                                        <MessageSquare size={17} />
                                                        My Property Enquiries
                                                    </button>
                                                </>
                                            )}

                                            <button
                                                type="button"
                                                className="dropdown-menu-item"
                                                onClick={() => navigateTo('/account-settings')}
                                            >
                                                <UserRound size={17} />
                                                Account Settings
                                            </button>

                                            <div className="dropdown-menu-divider" />

                                            <button
                                                type="button"
                                                className="dropdown-menu-item logout-menu-item"
                                                onClick={handleLogout}
                                            >
                                                <LogOut size={17} />
                                                Logout
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* MOBILE MENU BUTTON */}
                    <button
                        type="button"
                        className="mobile-menu-toggle"
                        aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={mobileMenuOpen}
                        onClick={() => {
                            setMobileMenuOpen(!mobileMenuOpen);
                            setMenuOpen(false);
                            setNotificationsOpen(false);
                        }}
                    >
                        {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
                    </button>
                </div>

                {/* SHARED PROFILE PHOTO INPUT */}
                {user && (
                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handlePhotoUpload}
                        hidden
                    />
                )}

                {/* MOBILE NAVIGATION */}
                {mobileMenuOpen && (
                    <div className="mobile-navigation">
                        <Link to="/" onClick={closeMenus}>Home</Link>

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

                        <div className="mobile-navigation-divider" />

                        {user ? (
                            <>
                                {/* MOBILE PROFILE PHOTO UPLOAD */}


                                <div className="mobile-profile-heading">

                                    {profilePhoto ? (
                                        <img
                                            src={profilePhoto}
                                            alt="Profile"
                                            className="mobile-profile-avatar"
                                        />
                                    ) : (
                                        <span className="mobile-profile-avatar mobile-profile-placeholder">
                                            <UserRound size={25} />
                                        </span>
                                    )}

                                    <div className="mobile-profile-info">
                                        <strong>{displayName}</strong>
                                        <span>{user.email || user.username}</span>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={openPhotoSelector}
                                >
                                    <Camera size={17} />
                                    {uploading
                                        ? 'Uploading...'
                                        : profilePhoto
                                            ? 'Change Profile Photo'
                                            : 'Upload Profile Photo'}
                                </button>

                                {profilePhoto && (
                                    <button
                                        type="button"
                                        disabled={uploading}
                                        className="mobile-delete-photo"
                                        onClick={handleDeleteProfilePhoto}
                                    >
                                        <Trash2 size={17} />
                                        Delete Profile Photo
                                    </button>
                                )}

                                <div className="mobile-navigation-divider" />

                                <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={openPhotoSelector}
                                >
                                    <Camera size={17} />
                                    {uploading
                                        ? 'Uploading...'
                                        : profilePhoto
                                            ? 'Change Profile Photo'
                                            : 'Upload Profile Photo'}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigateTo(dashboardPath)}
                                >
                                    <LayoutDashboard size={17} />
                                    My Dashboard
                                </button>

                                {user?.role !== 'admin' && (
                                    <button
                                        type="button"
                                        onClick={() => navigateTo('/add-property')}
                                    >
                                        <Plus size={17} />
                                        Post Property
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => navigateTo('/account-settings')}
                                >
                                    <UserRound size={17} />
                                    Account Settings
                                </button>

                                <button
                                    type="button"
                                    className="mobile-logout"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={17} />
                                    Logout
                                </button>
                            </>
                        ) : (
                            <div className="mobile-auth-actions">
                                <button
                                    type="button"
                                    onClick={() => navigateTo('/login')}
                                >
                                    Login
                                </button>

                                <button
                                    type="button"
                                    className="mobile-register-btn"
                                    onClick={() => navigateTo('/register')}
                                >
                                    Get Started
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </nav>
        </header>
    );
}

export default Navbar;
