
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import api from '../services/api';
import './CustomerDashboard.css';
import AccountSettings from './AccountSettings';

function CustomerDashboard({
    user,
    recentlyViewed = [],
    onRemoveRecentlyViewed,
    onClearRecentlyViewed
}) {
    const navigate = useNavigate();
    const location = useLocation();

    const dashboardBase = '/customer-dashboard';

    const activePage = location.pathname
        .replace(dashboardBase, '')
        .replace(/^\/+/, '') || 'overview';

    const [requests, setRequests] = useState([]);
    const [receivedRequests, setReceivedRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [receivedLoading, setReceivedLoading] = useState(true);
    const [error, setError] = useState('');

    const [favourites, setFavourites] = useState([]);
    const [favouritesLoading, setFavouritesLoading] = useState(true);

    const [myProperties, setMyProperties] = useState([]);
    const [propertiesLoading, setPropertiesLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);
    const [updatingRequestId, setUpdatingRequestId] = useState(null);

    // Messaging states
    const [activeRequestId, setActiveRequestId] = useState(null);
    const [activeConversationType, setActiveConversationType] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageDraft, setMessageDraft] = useState('');
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sendingMessage, setSendingMessage] = useState(false);
    const [messageError, setMessageError] = useState('');
    // Notification states
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(true);

    // Fetch enquiries sent by this customer
    const fetchRequests = async () => {
        try {
            const response = await api.get('bookings/my-enquiries/');
            setRequests(response.data);
            setError('');
        } catch (err) {
            console.error('Error fetching sent enquiries:', err);
            setError('Unable to load your sent enquiries.');
        } finally {
            setLoading(false);
        }
    };

    // Fetch enquiries received for this customer's properties
    const fetchReceivedRequests = async () => {
        try {
            const response = await api.get('bookings/received-enquiries/');
            setReceivedRequests(response.data);
        } catch (err) {
            console.error('Error fetching received enquiries:', err);
        } finally {
            setReceivedLoading(false);
        }
    };
    // Fetch notifications for the currently logged-in customer
    const fetchNotifications = async () => {
        try {
            const response = await api.get('bookings/notifications/');
            setNotifications(response.data.notifications || []);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            setNotificationsLoading(false);
        }
    };

    // Mark a received enquiry notification as read
    const markEnquiryAsRead = async (requestId) => {
        const unreadNotifications = notifications.filter(
            (notification) =>
                notification.notification_type === 'new_enquiry' &&
                Number(notification.rental_request) === Number(requestId) &&
                !notification.is_read
        );

        if (unreadNotifications.length === 0) return;

        try {
            await Promise.all(
                unreadNotifications.map((notification) =>
                    api.patch(
                        `bookings/notifications/${notification.id}/read/`
                    )
                )
            );

            setNotifications((previous) =>
                previous.map((notification) =>
                    unreadNotifications.some(
                        (item) => item.id === notification.id
                    )
                        ? { ...notification, is_read: true }
                        : notification
                )
            );
        } catch (err) {
            console.error('Error marking enquiry as read:', err);
        }
    };

    // Fetch properties and favourites
    const fetchDashboardData = async () => {
        try {
            const response = await api.get('properties/my-properties/');
            setMyProperties(response.data);
        } catch (err) {
            console.error('Error fetching properties:', err);
        } finally {
            setPropertiesLoading(false);
        }

        try {
            const response = await api.get('bookings/my-favourites/');
            setFavourites(response.data);
        } catch (err) {
            console.error('Error fetching favourites:', err);
        } finally {
            setFavouritesLoading(false);
        }
    };

    useEffect(() => {
        if (!user?.id) {
            setRequests([]);
            setReceivedRequests([]);
            setMyProperties([]);
            setFavourites([]);
            return;
        }

        // Clear the previous customer's dashboard data.
        setRequests([]);
        setReceivedRequests([]);
        setMyProperties([]);
        setFavourites([]);
        setNotifications([]);


        // Reset loading states.
        setLoading(true);
        setReceivedLoading(true);
        setPropertiesLoading(true);
        setFavouritesLoading(true);
        setError('');
        setNotificationsLoading(true);

        // Load data for the currently logged-in customer.
        fetchRequests();
        fetchReceivedRequests();
        fetchNotifications();
        fetchDashboardData();

        // Close any conversation belonging to the previous customer.
        setActiveRequestId(null);
        setActiveConversationType(null);
        setMessages([]);
        setMessageDraft('');
        setMessageError('');
    }, [user?.id]);


    // Automatically refresh notifications every 10 seconds
    useEffect(() => {
        if (!user?.id) return;

        const notificationInterval = setInterval(() => {
            fetchNotifications();
        }, 10000);

        return () => {
            clearInterval(notificationInterval);
        };
    }, [user?.id]);


    // Refresh enquiries
    const handleRefresh = async () => {
        setRefreshing(true);

        await Promise.all([
            fetchRequests(),
            fetchReceivedRequests()
        ]);

        setRefreshing(false);
    };

    // Accept or reject an enquiry received from another customer
    const handleEnquiryStatus = async (requestId, status) => {
        const action = status === 'accepted' ? 'accept' : 'reject';

        if (!window.confirm(`Are you sure you want to ${action} this enquiry?`)) {
            return;
        }

        setUpdatingRequestId(requestId);

        try {
            const response = await api.patch(
                `bookings/rental-requests/${requestId}/status/`,
                { status }
            );

            setReceivedRequests((previous) =>
                previous.map((request) =>
                    request.id === requestId
                        ? { ...request, ...response.data, status }
                        : request
                )
            );

            alert(`Enquiry ${status} successfully!`);
        } catch (err) {
            console.error('Error updating enquiry:', err);

            alert(
                err.response?.data?.error ||
                'Unable to update this enquiry.'
            );
        } finally {
            setUpdatingRequestId(null);
        }
    };

    // Open or close a conversation
    const openConversation = async (requestId, conversationType) => {
        if (
            activeRequestId === requestId &&
            activeConversationType === conversationType
        ) {
            setActiveRequestId(null);
            setActiveConversationType(null);
            setMessages([]);
            setMessageDraft('');
            setMessageError('');
            return;
        }

        setActiveRequestId(requestId);
        setActiveConversationType(conversationType);
        setMessages([]);
        setMessageDraft('');
        setMessageError('');
        setMessagesLoading(true);

        try {
            const response = await api.get(
                `bookings/rental-requests/${requestId}/messages/`
            );

            setMessages(response.data);
            // Remove unread chat badges for this conversation
            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.notification_type === 'new_message' &&
                        Number(notification.rental_request) === Number(requestId)
                        ? { ...notification, is_read: true }
                        : notification
                )
            );
        } catch (err) {
            console.error('Error loading conversation:', err);

            setMessageError(
                err.response?.data?.error ||
                'Unable to load conversation.'
            );
        } finally {
            setMessagesLoading(false);
        }
    };

    // Send a message in either direction
    const handleSendMessage = async (requestId) => {
        const trimmedMessage = messageDraft.trim();

        if (!trimmedMessage || sendingMessage) return;

        setSendingMessage(true);
        setMessageError('');

        try {
            const response = await api.post(
                `bookings/rental-requests/${requestId}/messages/`,
                { message: trimmedMessage }
            );

            setMessages((previousMessages) => [
                ...previousMessages,
                response.data
            ]);

            setMessageDraft('');
        } catch (err) {
            console.error('Error sending message:', err);

            setMessageError(
                err.response?.data?.error ||
                'Unable to send message. Please try again.'
            );
        } finally {
            setSendingMessage(false);
        }
    };

    // Remove a favourite
    const handleRemoveFavourite = async (favouriteId) => {
        if (!window.confirm('Remove this property from favourites?')) return;

        try {
            await api.delete(`bookings/favourites/${favouriteId}/delete/`);

            setFavourites((previous) =>
                previous.filter((item) => item.id !== favouriteId)
            );

            alert('Property removed from favourites!');
        } catch (err) {
            console.error(err);
            alert('Unable to remove favourite.');
        }
    };

    // Delete one of this customer's properties
    const handleDeleteProperty = async (propertyId) => {
        if (!window.confirm('Are you sure you want to delete this property?')) {
            return;
        }

        try {
            await api.delete(`properties/${propertyId}/`);

            setMyProperties((previous) =>
                previous.filter((property) => property.id !== propertyId)
            );

            alert('Property deleted successfully!');
        } catch (err) {
            console.error(err);
            alert('Unable to delete property.');
        }
    };

    const pendingRequests = requests.filter(
        (item) => item.status === 'pending'
    ).length;

    const acceptedRequests = requests.filter(
        (item) => item.status === 'accepted'
    ).length;

    const rejectedRequests = requests.filter(
        (item) => item.status === 'rejected'
    ).length;

    const pendingReceivedRequests = receivedRequests.filter(
        (item) => item.status === 'pending'
    ).length;

    const availableProperties = myProperties.filter(
        (property) => property.is_available
    ).length;

    const unavailableProperties = myProperties.length - availableProperties;

    const getListingLabel = (type) =>
        type === 'sale' ? 'For Sale' : 'For Rent';

    const getStatusStyle = (status) => {
        if (status === 'accepted') {
            return {
                background: '#dcfce7',
                color: '#15803d'
            };
        }

        if (status === 'rejected') {
            return {
                background: '#fee2e2',
                color: '#dc2626'
            };
        }

        return {
            background: '#fef3c7',
            color: '#b45309'
        };
    };

    const buttonStyle = {
        padding: '11px 16px',
        color: 'white',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: '600'
    };

    const sectionStyle = {
        marginTop: '40px',
        marginBottom: '20px'
    };

    const cardStyle = {
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '18px',
        background: '#ffffff'
    };


    // Reusable conversation panel for sent and received enquiries
    const renderConversation = (request, conversationType) => {
        const isOpen =
            activeRequestId === request.id &&
            activeConversationType === conversationType;

        const hasUnreadMessage = notifications.some(
            (notification) =>
                notification.notification_type === 'new_message' &&
                Number(notification.rental_request) === Number(request.id) &&
                !notification.is_read
        );

        return (
            <>
                <button
                    type="button"
                    onClick={() => openConversation(request.id, conversationType)}
                    style={{
                        ...buttonStyle,
                        width: '100%',
                        marginTop: '10px',
                        background: '#0f766e',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                    }}
                >
                    {isOpen ? 'Close Conversation' : 'Messages / Chat'}

                    {!isOpen && hasUnreadMessage && (
                        <span className="dashboard-unread-badge">
                            New
                        </span>
                    )}
                </button>

                {isOpen && (
                    <div style={{
                        marginTop: '18px',
                        padding: '15px',
                        border: '1px solid #ccfbf1',
                        borderRadius: '10px',
                        background: '#f0fdfa'
                    }}>
                        <h4 style={{
                            marginBottom: '15px',
                            color: '#134e4a'
                        }}>
                            Conversation
                        </h4>

                        {messagesLoading ? (
                            <p style={{ color: '#64748b' }}>
                                Loading messages...
                            </p>
                        ) : (
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                padding: '5px 0'
                            }}>
                                {messages.length === 0 ? (
                                    <p style={{
                                        color: '#64748b',
                                        textAlign: 'center',
                                        padding: '15px 0'
                                    }}>
                                        No messages yet. Start the conversation!
                                    </p>
                                ) : (
                                    messages.map((message) => {
                                        const isMyMessage =
                                            message.sender_username === user?.username;

                                        return (
                                            <div
                                                key={message.id}
                                                style={{
                                                    alignSelf: isMyMessage
                                                        ? 'flex-end'
                                                        : 'flex-start',
                                                    maxWidth: '85%',
                                                    padding: '10px 12px',
                                                    borderRadius: '10px',
                                                    background: isMyMessage
                                                        ? '#dbeafe'
                                                        : '#ffffff',
                                                    border: '1px solid #e2e8f0'
                                                }}
                                            >
                                                <p style={{
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    color: '#475569',
                                                    marginBottom: '5px'
                                                }}>
                                                    {isMyMessage ? 'You' : 'Other Customer'}
                                                </p>

                                                <p style={{
                                                    color: '#1e293b',
                                                    fontSize: '14px',
                                                    lineHeight: '1.5',
                                                    whiteSpace: 'pre-wrap',
                                                    overflowWrap: 'anywhere'
                                                }}>
                                                    {message.message}
                                                </p>

                                                <p style={{
                                                    color: '#64748b',
                                                    fontSize: '10px',
                                                    marginTop: '6px',
                                                    textAlign: 'right'
                                                }}>
                                                    {new Date(message.created_at).toLocaleString('en-IN')}
                                                </p>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {messageError && (
                            <p style={{
                                color: '#dc2626',
                                fontSize: '13px',
                                marginTop: '10px'
                            }}>
                                {messageError}
                            </p>
                        )}

                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                handleSendMessage(request.id);
                            }}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                                marginTop: '15px'
                            }}
                        >
                            <textarea
                                value={messageDraft}
                                onChange={(event) => setMessageDraft(event.target.value)}
                                placeholder="Write a message..."
                                rows="3"
                                disabled={sendingMessage || messagesLoading}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '7px',
                                    resize: 'vertical',
                                    fontFamily: 'inherit',
                                    boxSizing: 'border-box'
                                }}
                            />

                            <button
                                type="submit"
                                disabled={
                                    !messageDraft.trim() ||
                                    sendingMessage ||
                                    messagesLoading
                                }
                                style={{
                                    ...buttonStyle,
                                    background: '#0f766e',
                                    opacity:
                                        !messageDraft.trim() ||
                                            sendingMessage ||
                                            messagesLoading ? 0.6 : 1
                                }}
                            >
                                {sendingMessage ? 'Sending...' : 'Send Message'}
                            </button>
                        </form>
                    </div>
                )}
            </>
        );
    };



    return (
        <div className="customer-dashboard dashboard-layout">

            <aside className="dashboard-sidebar">
                <div className="dashboard-sidebar-brand">
                    <h2>ANGAN</h2>
                    <span>MY ACCOUNT</span>
                </div>

                <nav className="dashboard-sidebar-nav">
                    {[
                        { id: 'overview', label: 'Overview', icon: '⌂' },
                        { id: 'properties', label: 'My Properties', icon: '⌂' },
                        { id: 'received-enquiries', label: 'Received Enquiries', icon: '↓' },
                        { id: 'sent-enquiries', label: 'Sent Enquiries', icon: '↑' },
                        { id: 'favourites', label: 'My Favourites', icon: '♡' },
                        { id: 'recently-viewed', label: 'Recently Viewed', icon: '◷' },
                        { id: 'profile', label: 'My Profile', icon: '♙' },
                        { id: 'settings', label: 'Account Settings', icon: '⚙' }
                    ].map((item) => (
                        <button
                            key={item.id}
                            className={`dashboard-sidebar-link ${activePage === item.id ? 'active' : ''
                                }`}
                            onClick={() =>
                                navigate(
                                    item.id === 'overview'
                                        ? dashboardBase
                                        : `${dashboardBase}/${item.id}`
                                )
                            }
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>

                <button
                    className="dashboard-sidebar-home"
                    onClick={() => navigate('/')}
                >
                    ← Back to Website
                </button>
            </aside>


            <main className="dashboard-main-content">

                {activePage === 'profile' && (
                    <section className="dashboard-section">
                        <span className="dashboard-eyebrow">
                            YOUR PERSONAL SPACE
                        </span>

                        <h1>My Profile</h1>

                        <p className="dashboard-section-description">
                            View your Angan Properties customer account.
                        </p>

                        <div className="dashboard-card" style={{ maxWidth: '650px' }}>
                            <div style={{ marginBottom: '20px' }}>
                                <span className="dashboard-eyebrow">CUSTOMER ACCOUNT</span>
                                <h2>{user?.username || 'Customer'}</h2>
                            </div>

                            <div className="dashboard-detail-row">
                                <strong>Username</strong>
                                <span>{user?.username || 'Not available'}</span>
                            </div>

                            <div className="dashboard-detail-row">
                                <strong>Email</strong>
                                <span>{user?.email || 'Not available'}</span>
                            </div>

                            <button
                                className="dashboard-primary-button"
                                style={{ marginTop: '25px' }}
                                onClick={() => navigate(`${dashboardBase}/settings`)}
                            >
                                Edit Account Information
                            </button>
                        </div>
                    </section>
                )}
                {activePage === 'settings' && (
                    <AccountSettings />
                )}
                {activePage === 'overview' && (
                    <>
                        {/* PREMIUM DASHBOARD HEADER */}

                        <header className="dashboard-header">
                            <div>
                                <span className="dashboard-eyebrow">
                                    YOUR PERSONAL SPACE
                                </span>

                                <h1>Welcome back{user?.username ? `, ${user.username}` : ''}</h1>

                                <p>
                                    Manage your properties, enquiries, conversations and favourites
                                    from one place.
                                </p>
                            </div>

                            <div className="dashboard-header-actions">
                                <button
                                    className="dashboard-primary-button"
                                    onClick={() => navigate('/add-property')}
                                >
                                    + Post Property
                                </button>

                                <button
                                    className="dashboard-secondary-button"
                                    onClick={() => navigate('/')}
                                >
                                    Explore Properties
                                </button>
                            </div>
                        </header>

                        {/* QUICK ACTIONS */}

                        <div className="dashboard-section">
                            <span className="dashboard-eyebrow">
                                QUICK ACCESS
                            </span>

                            <div className="dashboard-header-actions">
                                <button
                                    className="dashboard-secondary-button"
                                    onClick={() => navigate('/?type=sale')}
                                >
                                    Buy Property
                                </button>

                                <button
                                    className="dashboard-secondary-button"
                                    onClick={() => navigate('/?type=rent')}
                                >
                                    Rent Property
                                </button>

                                <button
                                    className="dashboard-secondary-button"
                                    onClick={() => navigate('/add-property')}
                                >
                                    List a Property
                                </button>
                            </div>
                        </div>

                        {/* DASHBOARD STATISTICS */}

                        <section className="dashboard-section">
                            <span className="dashboard-eyebrow">
                                YOUR ACTIVITY
                            </span>

                            <div className="dashboard-stats-grid">
                                {[
                                    {
                                        label: 'My Properties',
                                        value: myProperties.length
                                    },
                                    {
                                        label: 'Available Properties',
                                        value: availableProperties
                                    },
                                    {
                                        label: 'Sent Enquiries',
                                        value: requests.length
                                    },
                                    {
                                        label: 'Received Enquiries',
                                        value: receivedRequests.length
                                    },
                                    {
                                        label: 'Pending Received',
                                        value: pendingReceivedRequests
                                    },
                                    {
                                        label: 'My Favourites',
                                        value: favourites.length
                                    }
                                ].map((item) => (
                                    <div className="dashboard-stat-card" key={item.label}>
                                        <p className="dashboard-stat-label">
                                            {item.label}
                                        </p>

                                        <h2 className="dashboard-stat-value">
                                            {item.value}
                                        </h2>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </>
                )}


                {activePage === 'received-enquiries' && (
                    <>
                        {/* RECEIVED ENQUIRIES */}

                        <section className="dashboard-section">
                            <div className="dashboard-section-heading">
                                <div>
                                    <span className="dashboard-eyebrow">PROPERTY INTEREST</span>
                                    <h2>Enquiries Received ({receivedRequests.length})</h2>
                                    <p className="dashboard-section-description">
                                        Manage enquiries from customers interested in your properties.
                                    </p>
                                </div>

                                <button
                                    className="dashboard-secondary-button"
                                    onClick={handleRefresh}
                                    disabled={refreshing}
                                >
                                    {refreshing ? 'Refreshing...' : '↻ Refresh Enquiries'}
                                </button>
                            </div>

                            {receivedLoading && (
                                <p>Loading received enquiries...</p>
                            )}

                            {!receivedLoading && receivedRequests.length === 0 && (
                                <div className="dashboard-empty-state">
                                    <h3>No Enquiries Received Yet</h3>
                                    <p>
                                        Enquiries about your posted properties will appear here.
                                    </p>
                                </div>
                            )}

                            <div className="dashboard-card-grid">
                                {receivedRequests.map((request) => (
                                    <div className="dashboard-card" key={request.id}>
                                        <div className="dashboard-enquiry-top">
                                            <span className="dashboard-enquiry-label">
                                                Received Enquiry

                                                {notifications.some(
                                                    (notification) =>
                                                        notification.notification_type === 'new_enquiry' &&
                                                        Number(notification.rental_request) === Number(request.id) &&
                                                        !notification.is_read
                                                ) && (
                                                        <span className="dashboard-unread-badge">
                                                            New
                                                        </span>
                                                    )}
                                            </span>
                                            <span className={`dashboard-status dashboard-status-${request.status}`}>
                                                {request.status}
                                            </span>
                                        </div>

                                        <h3>{request.property_title}</h3>

                                        <p className="dashboard-card-muted">
                                            📍 {request.property_location || 'Location unavailable'}
                                        </p>

                                        <div className="dashboard-detail-row">
                                            <strong>Enquiry from</strong>
                                            <span>{request.customer_username || 'Customer'}</span>
                                        </div>

                                        <div className="dashboard-message-preview">
                                            <strong>Customer's Message</strong>
                                            <p>
                                                {request.message || 'No message provided'}
                                            </p>
                                        </div>

                                        <p className="dashboard-enquiry-id">
                                            Enquiry ID: #{request.id}
                                        </p>

                                        <button
                                            className="dashboard-secondary-button dashboard-full-button"
                                            onClick={() => navigate(`/properties/${request.property}`)}
                                        >
                                            View Property
                                        </button>
                                        <button
                                            className="dashboard-secondary-button dashboard-full-button"
                                            onClick={async () => {
                                                await markEnquiryAsRead(request.id);
                                                openConversation(request.id, 'received');
                                            }}
                                        >
                                            Open Enquiry
                                        </button>
                                        {request.status === 'pending' && (
                                            <div className="dashboard-action-row">
                                                <button
                                                    className="dashboard-accept-button"
                                                    onClick={() => handleEnquiryStatus(request.id, 'accepted')}
                                                    disabled={updatingRequestId === request.id}
                                                >
                                                    {updatingRequestId === request.id ? 'Updating...' : 'Accept'}
                                                </button>

                                                <button
                                                    className="dashboard-reject-button"
                                                    onClick={() => handleEnquiryStatus(request.id, 'rejected')}
                                                    disabled={updatingRequestId === request.id}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}

                                        {renderConversation(request, 'received')}
                                    </div>
                                ))}
                            </div>
                        </section>
                    </>
                )}


                <hr style={{
                    margin: '40px 0',
                    border: 'none',
                    borderTop: '1px solid #e2e8f0'
                }} />

                {activePage === 'sent-enquiries' && (
                    <>


                        {/* SENT ENQUIRIES */}

                        <section className="dashboard-section">
                            <div className="dashboard-section-heading">
                                <div>
                                    <span className="dashboard-eyebrow">YOUR PROPERTY INTEREST</span>
                                    <h2>My Sent Enquiries ({requests.length})</h2>
                                    <p className="dashboard-section-description">
                                        Follow the progress of enquiries you have sent to other customers.
                                    </p>
                                </div>
                            </div>

                            {/* ENQUIRY STATUS SUMMARY */}

                            <div className="dashboard-stats-grid dashboard-enquiry-stats">
                                {[
                                    { label: 'Pending', value: pendingRequests, status: 'pending' },
                                    { label: 'Accepted', value: acceptedRequests, status: 'accepted' },
                                    { label: 'Rejected', value: rejectedRequests, status: 'rejected' }
                                ].map((item) => (
                                    <div className="dashboard-stat-card" key={item.label}>
                                        <p className="dashboard-stat-label">{item.label}</p>
                                        <h2 className={`dashboard-stat-value dashboard-stat-${item.status}`}>
                                            {item.value}
                                        </h2>
                                    </div>
                                ))}
                            </div>

                            {loading && <p>Loading your sent enquiries...</p>}

                            {error && (
                                <p className="dashboard-error-message">{error}</p>
                            )}

                            {!loading && !error && requests.length === 0 && (
                                <div className="dashboard-empty-state">
                                    <h3>No Sent Enquiries Yet</h3>
                                    <p>
                                        Explore available properties and contact another customer to get started.
                                    </p>

                                    <button
                                        className="dashboard-primary-button"
                                        onClick={() => navigate('/')}
                                        style={{ marginTop: '20px' }}
                                    >
                                        Explore Properties
                                    </button>
                                </div>
                            )}

                            <div className="dashboard-card-grid">
                                {requests.map((request) => (
                                    <div className="dashboard-card" key={request.id}>
                                        <div className="dashboard-enquiry-top">
                                            <span className="dashboard-enquiry-label">
                                                {getListingLabel(request.listing_type)}
                                            </span>

                                            <span className={`dashboard-status dashboard-status-${request.status}`}>
                                                {request.status}
                                            </span>
                                        </div>

                                        <h3>{request.property_title}</h3>

                                        <p className="dashboard-card-muted">
                                            📍 {request.property_location || 'Location unavailable'}
                                        </p>

                                        <div className="dashboard-message-preview">
                                            <strong>Your Message</strong>
                                            <p>
                                                {request.message || 'No message provided'}
                                            </p>
                                        </div>

                                        <p className="dashboard-enquiry-id">
                                            Enquiry ID: #{request.id}
                                        </p>

                                        <button
                                            className="dashboard-secondary-button dashboard-full-button"
                                            onClick={() => navigate(`/properties/${request.property}`)}
                                        >
                                            View Property
                                        </button>

                                        {renderConversation(request, 'sent')}
                                    </div>
                                ))}
                            </div>
                        </section>

                    </>
                )}
                <hr style={{
                    margin: '40px 0',
                    border: 'none',
                    borderTop: '1px solid #e2e8f0'
                }} />
                {activePage === 'properties' && (
                    <>

                        {/* MY PROPERTIES */}

                        <section className="dashboard-section">
                            <div className="dashboard-section-heading">
                                <div>
                                    <span className="dashboard-eyebrow">YOUR LISTINGS</span>
                                    <h2>My Properties ({myProperties.length})</h2>
                                    <p className="dashboard-section-description">
                                        Manage and update the properties you have listed on Angan.
                                    </p>
                                </div>

                                <button
                                    className="dashboard-primary-button"
                                    onClick={() => navigate('/add-property')}
                                >
                                    + Add Property
                                </button>
                            </div>

                            {propertiesLoading && <p>Loading your properties...</p>}

                            {!propertiesLoading && myProperties.length === 0 && (
                                <div className="dashboard-empty-state">
                                    <h3>No Properties Listed Yet</h3>
                                    <p>
                                        Share your first property with the Angan community.
                                    </p>

                                    <button
                                        className="dashboard-primary-button"
                                        onClick={() => navigate('/add-property')}
                                        style={{ marginTop: '20px' }}
                                    >
                                        Post Your First Property
                                    </button>
                                </div>
                            )}

                            <div className="dashboard-card-grid">
                                {myProperties.map((property) => (
                                    <div className="dashboard-card dashboard-property-card" key={property.id}>
                                        <div className="dashboard-enquiry-top">
                                            <span className="dashboard-enquiry-label">
                                                {getListingLabel(property.listing_type)}
                                            </span>

                                            <span className={`dashboard-status ${property.is_available
                                                ? 'dashboard-status-accepted'
                                                : 'dashboard-status-rejected'
                                                }`}>
                                                {property.is_available ? 'Available' : 'Unavailable'}
                                            </span>
                                        </div>

                                        <h3>{property.title}</h3>

                                        <p className="dashboard-card-muted">
                                            📍 {property.location || 'Location unavailable'}
                                        </p>

                                        <div className="dashboard-property-details">
                                            <div>
                                                <span>Property Type</span>
                                                <strong>{property.property_type || 'Not specified'}</strong>
                                            </div>

                                            <div>
                                                <span>Listing Purpose</span>
                                                <strong>{getListingLabel(property.listing_type)}</strong>
                                            </div>
                                        </div>

                                        <div className="dashboard-property-actions">
                                            <button
                                                className="dashboard-primary-button"
                                                onClick={() => navigate(`/edit-property/${property.id}`)}
                                            >
                                                Edit Property
                                            </button>

                                            <button
                                                className="dashboard-delete-button"
                                                onClick={() => handleDeleteProperty(property.id)}
                                            >
                                                Delete Property
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </>
                )}
                <hr style={{
                    margin: '40px 0',
                    border: 'none',
                    borderTop: '1px solid #e2e8f0'
                }} />
                {activePage === 'favourites' && (
                    <>
                        {/* MY FAVOURITES */}

                        <section className="dashboard-section">
                            <div className="dashboard-section-heading">
                                <div>
                                    <span className="dashboard-eyebrow">YOUR SAVED COLLECTION</span>
                                    <h2>My Favourite Properties ({favourites.length})</h2>
                                    <p className="dashboard-section-description">
                                        Properties you've saved to revisit later.
                                    </p>
                                </div>
                            </div>

                            {favouritesLoading && <p>Loading favourites...</p>}

                            {!favouritesLoading && favourites.length === 0 && (
                                <div className="dashboard-empty-state">
                                    <h3>No Favourite Properties Yet</h3>
                                    <p>
                                        Save properties you love while exploring Angan.
                                    </p>

                                    <button
                                        className="dashboard-primary-button"
                                        onClick={() => navigate('/')}
                                        style={{ marginTop: '20px' }}
                                    >
                                        Discover Properties
                                    </button>
                                </div>
                            )}

                            <div className="dashboard-card-grid">
                                {favourites.map((favourite) => (
                                    <div className="dashboard-card" key={favourite.id}>
                                        <span className="dashboard-eyebrow">
                                            SAVED PROPERTY
                                        </span>

                                        <h3>{favourite.property_title}</h3>

                                        <div className="dashboard-property-actions">
                                            <button
                                                className="dashboard-primary-button"
                                                onClick={() => navigate(`/properties/${favourite.property}`)}
                                            >
                                                View Property
                                            </button>

                                            <button
                                                className="dashboard-delete-button"
                                                onClick={() => handleRemoveFavourite(favourite.id)}
                                            >
                                                Remove Favourite
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </>
                )}

                {activePage === 'recently-viewed' && (
                    <>
                        {/* RECENTLY VIEWED PROPERTIES */}

                        <section className="dashboard-section recently-viewed-section">
                            <div className="dashboard-section-heading">
                                <div>
                                    <span className="dashboard-eyebrow">YOUR BROWSING HISTORY</span>
                                    <h2>Recently Viewed Properties ({recentlyViewed.length})</h2>
                                    <p className="dashboard-section-description">
                                        Continue exploring properties you viewed earlier.
                                    </p>
                                </div>

                                {recentlyViewed.length > 0 && (
                                    <button
                                        className="dashboard-delete-button"
                                        onClick={() => {
                                            if (window.confirm('Clear your entire recently viewed history?')) {
                                                onClearRecentlyViewed?.();
                                            }
                                        }}
                                    >
                                        Clear History
                                    </button>
                                )}
                            </div>

                            {recentlyViewed.length === 0 ? (
                                <div className="dashboard-empty-state">
                                    <h3>No Recently Viewed Properties</h3>
                                    <p>
                                        Properties you explore will appear here for easy access.
                                    </p>

                                    <button
                                        className="dashboard-primary-button"
                                        onClick={() => navigate('/')}
                                        style={{ marginTop: '20px' }}
                                    >
                                        Explore Properties
                                    </button>
                                </div>
                            ) : (
                                <div className="dashboard-card-grid">
                                    {recentlyViewed.map((property) => (
                                        <div className="dashboard-card recently-viewed-card" key={property.id}>
                                            <div className="recently-viewed-image">
                                                <img
                                                    src={
                                                        property.image ||
                                                        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'
                                                    }
                                                    alt={property.title || 'Property'}
                                                />

                                                <span className="dashboard-status dashboard-status-accepted">
                                                    Recently Viewed
                                                </span>
                                            </div>

                                            <div className="recently-viewed-content">
                                                <span className="dashboard-eyebrow">
                                                    {property.property_type?.toUpperCase() || 'PROPERTY'}
                                                </span>

                                                <h3>{property.title}</h3>

                                                <p className="dashboard-card-muted">
                                                    📍 {property.location || 'Location unavailable'}
                                                </p>

                                                {property.area_sqft && (
                                                    <p className="dashboard-card-muted">
                                                        {Number(property.area_sqft).toLocaleString('en-IN')} sq.ft.
                                                    </p>
                                                )}

                                                <h3 className="recently-viewed-price">
                                                    ₹{Number(
                                                        property.listing_type === 'sale'
                                                            ? property.sale_price
                                                            : property.rent
                                                    ).toLocaleString('en-IN')}
                                                    {property.listing_type === 'rent' && (
                                                        <small> / month</small>
                                                    )}
                                                </h3>

                                                <div className="dashboard-property-actions">
                                                    <button
                                                        className="dashboard-primary-button"
                                                        onClick={() => navigate(`/properties/${property.id}`)}
                                                    >
                                                        View Again
                                                    </button>

                                                    <button
                                                        className="dashboard-delete-button"
                                                        onClick={() => onRemoveRecentlyViewed?.(property.id)}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                )}

                <div className="dashboard-bottom-action">
                    <button
                        className="dashboard-secondary-button"
                        onClick={() => navigate('/')}
                    >
                        ← Back to Home
                    </button>
                </div>
            </main>
        </div>
    );
}


export default CustomerDashboard;
