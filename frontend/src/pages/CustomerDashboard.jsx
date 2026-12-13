
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function CustomerDashboard({ user }) {
    const navigate = useNavigate();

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

        // Reset loading states.
        setLoading(true);
        setReceivedLoading(true);
        setPropertiesLoading(true);
        setFavouritesLoading(true);
        setError('');

        // Load data for the currently logged-in customer.
        fetchRequests();
        fetchReceivedRequests();
        fetchDashboardData();

        // Close any conversation belonging to the previous customer.
        setActiveRequestId(null);
        setActiveConversationType(null);
        setMessages([]);
        setMessageDraft('');
        setMessageError('');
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

        return (
            <>
                <button
                    onClick={() => openConversation(request.id, conversationType)}
                    style={{
                        ...buttonStyle,
                        width: '100%',
                        marginTop: '10px',
                        background: '#0f766e'
                    }}
                >
                    {isOpen ? 'Close Conversation' : 'Messages / Chat'}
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
                                        // Identify messages sent by the currently logged-in customer.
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
                                            messagesLoading
                                            ? 0.6
                                            : 1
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
        <div className="container" style={{ padding: '40px 0' }}>

            {/* HEADER */}

            <h1>My Customer Dashboard</h1>

            <p style={{ color: '#64748b', marginTop: '10px' }}>
                Manage your properties, enquiries, conversations and favourites.
            </p>

            {/* QUICK ACTIONS */}

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '15px',
                margin: '30px 0'
            }}>
                <button
                    onClick={() => navigate('/add-property')}
                    style={{ ...buttonStyle, background: '#1c2922' }}
                >
                    + Post Property
                </button>

                <button
                    onClick={() => navigate('/?type=sale')}
                    style={{ ...buttonStyle, background: '#2563eb' }}
                >
                    Buy Property
                </button>

                <button
                    onClick={() => navigate('/?type=rent')}
                    style={{ ...buttonStyle, background: '#0f766e' }}
                >
                    Rent Property
                </button>

                <button
                    onClick={() => navigate('/')}
                    style={{ ...buttonStyle, background: '#64748b' }}
                >
                    Browse Properties
                </button>
            </div>

            {/* DASHBOARD STATISTICS */}

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '15px',
                marginTop: '30px'
            }}>
                {[
                    { label: 'My Properties', value: myProperties.length, color: '#2563eb' },
                    { label: 'Available Properties', value: availableProperties, color: '#16a34a' },
                    { label: 'Sent Enquiries', value: requests.length, color: '#0f766e' },
                    { label: 'Received Enquiries', value: receivedRequests.length, color: '#7c3aed' },
                    { label: 'Pending Received', value: pendingReceivedRequests, color: '#d97706' },
                    { label: 'My Favourites', value: favourites.length, color: '#db2777' }
                ].map((item) => (
                    <div key={item.label} style={cardStyle}>
                        <p style={{ color: '#64748b' }}>{item.label}</p>
                        <h1 style={{ color: item.color, marginTop: '8px' }}>
                            {item.value}
                        </h1>
                    </div>
                ))}
            </div>

            {/* RECEIVED ENQUIRIES */}

            <div style={sectionStyle}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                }}>
                    <h2>Enquiries Received ({receivedRequests.length})</h2>

                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        style={{
                            ...buttonStyle,
                            background: '#315f9f',
                            opacity: refreshing ? 0.6 : 1
                        }}
                    >
                        {refreshing ? 'Refreshing...' : '↻ Refresh Enquiries'}
                    </button>
                </div>

                <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Manage enquiries from other customers about your properties.
                </p>

                {receivedLoading && <p>Loading received enquiries...</p>}

                {!receivedLoading && receivedRequests.length === 0 && (
                    <div style={{
                        ...cardStyle,
                        textAlign: 'center',
                        marginTop: '20px',
                        padding: '30px'
                    }}>
                        <h3>No Enquiries Received Yet</h3>
                        <p style={{ color: '#64748b', marginTop: '10px' }}>
                            Enquiries about your posted properties will appear here.
                        </p>
                    </div>
                )}

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '20px',
                    marginTop: '20px'
                }}>
                    {receivedRequests.map((request) => (
                        <div key={request.id} style={cardStyle}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '10px',
                                marginBottom: '15px'
                            }}>
                                <span style={{
                                    background: '#ede9fe',
                                    color: '#6d28d9',
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '600'
                                }}>
                                    Received Enquiry
                                </span>

                                <span style={{
                                    ...getStatusStyle(request.status),
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    textTransform: 'capitalize'
                                }}>
                                    {request.status}
                                </span>
                            </div>

                            <h3>{request.property_title}</h3>

                            <p style={{ color: '#64748b', marginTop: '8px' }}>
                                📍 {request.property_location || 'Location unavailable'}
                            </p>

                            <p style={{ marginTop: '10px' }}>
                                <strong>Enquiry from:</strong>{' '}
                                {request.customer_username || 'Customer'}
                            </p>

                            <div style={{
                                background: '#f8fafc',
                                padding: '12px',
                                borderRadius: '8px',
                                marginTop: '15px'
                            }}>
                                <strong>Customer's Message</strong>
                                <p style={{
                                    color: '#475569',
                                    marginTop: '6px',
                                    overflowWrap: 'anywhere'
                                }}>
                                    {request.message || 'No message provided'}
                                </p>
                            </div>

                            <p style={{
                                color: '#64748b',
                                fontSize: '13px',
                                marginTop: '12px'
                            }}>
                                Enquiry ID: #{request.id}
                            </p>

                            <button
                                onClick={() => navigate(`/properties/${request.property}`)}
                                style={{
                                    ...buttonStyle,
                                    width: '100%',
                                    marginTop: '12px',
                                    background: '#315f9f'
                                }}
                            >
                                View Property
                            </button>

                            {request.status === 'pending' && (
                                <div style={{
                                    display: 'flex',
                                    gap: '10px',
                                    marginTop: '10px'
                                }}>
                                    <button
                                        onClick={() => handleEnquiryStatus(request.id, 'accepted')}
                                        disabled={updatingRequestId === request.id}
                                        style={{
                                            ...buttonStyle,
                                            flex: 1,
                                            background: '#16a34a',
                                            opacity: updatingRequestId === request.id ? 0.6 : 1
                                        }}
                                    >
                                        {updatingRequestId === request.id ? 'Updating...' : 'Accept'}
                                    </button>

                                    <button
                                        onClick={() => handleEnquiryStatus(request.id, 'rejected')}
                                        disabled={updatingRequestId === request.id}
                                        style={{
                                            ...buttonStyle,
                                            flex: 1,
                                            background: '#dc2626',
                                            opacity: updatingRequestId === request.id ? 0.6 : 1
                                        }}
                                    >
                                        Reject
                                    </button>
                                </div>
                            )}

                            {renderConversation(request, 'received')}
                        </div>
                    ))}
                </div>
            </div>

            <hr style={{
                margin: '40px 0',
                border: 'none',
                borderTop: '1px solid #e2e8f0'
            }} />

            {/* SENT ENQUIRIES */}

            <div style={sectionStyle}>
                <h2>My Sent Enquiries ({requests.length})</h2>

                <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Track enquiries you have sent to other customers.
                </p>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '15px',
                    marginTop: '20px'
                }}>
                    {[
                        { label: 'Pending', value: pendingRequests, color: '#d97706' },
                        { label: 'Accepted', value: acceptedRequests, color: '#16a34a' },
                        { label: 'Rejected', value: rejectedRequests, color: '#dc2626' }
                    ].map((item) => (
                        <div key={item.label} style={cardStyle}>
                            <p style={{ color: '#64748b' }}>{item.label}</p>
                            <h2 style={{ color: item.color, marginTop: '8px' }}>
                                {item.value}
                            </h2>
                        </div>
                    ))}
                </div>

                {loading && <p>Loading your sent enquiries...</p>}

                {error && (
                    <p style={{ color: 'red', marginTop: '15px' }}>{error}</p>
                )}

                {!loading && !error && requests.length === 0 && (
                    <div style={{
                        ...cardStyle,
                        textAlign: 'center',
                        marginTop: '20px',
                        padding: '35px'
                    }}>
                        <h3>No Sent Enquiries Yet</h3>
                        <p style={{ color: '#64748b', margin: '12px 0 20px' }}>
                            Browse properties and contact another customer to get started.
                        </p>

                        <button
                            onClick={() => navigate('/')}
                            style={{ ...buttonStyle, background: '#315f9f' }}
                        >
                            Explore Properties
                        </button>
                    </div>
                )}

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '20px',
                    marginTop: '20px'
                }}>
                    {requests.map((request) => (
                        <div key={request.id} style={cardStyle}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '10px',
                                marginBottom: '15px'
                            }}>
                                <span style={{
                                    background: '#dbeafe',
                                    color: '#1d4ed8',
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '600'
                                }}>
                                    {getListingLabel(request.listing_type)}
                                </span>

                                <span style={{
                                    ...getStatusStyle(request.status),
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    textTransform: 'capitalize'
                                }}>
                                    {request.status}
                                </span>
                            </div>

                            <h3>{request.property_title}</h3>

                            <p style={{
                                color: '#64748b',
                                marginTop: '8px'
                            }}>
                                📍 {request.property_location || 'Location unavailable'}
                            </p>

                            <div style={{
                                background: '#f8fafc',
                                padding: '12px',
                                borderRadius: '8px',
                                marginTop: '15px'
                            }}>
                                <strong>Your Message</strong>
                                <p style={{
                                    color: '#475569',
                                    marginTop: '6px',
                                    overflowWrap: 'anywhere'
                                }}>
                                    {request.message || 'No message provided'}
                                </p>
                            </div>

                            <p style={{
                                color: '#64748b',
                                fontSize: '13px',
                                marginTop: '12px'
                            }}>
                                Enquiry ID: #{request.id}
                            </p>

                            <button
                                onClick={() => navigate(`/properties/${request.property}`)}
                                style={{
                                    ...buttonStyle,
                                    width: '100%',
                                    marginTop: '12px',
                                    background: '#315f9f'
                                }}
                            >
                                View Property
                            </button>

                            {renderConversation(request, 'sent')}
                        </div>
                    ))}
                </div>
            </div>

            <hr style={{
                margin: '40px 0',
                border: 'none',
                borderTop: '1px solid #e2e8f0'
            }} />

            {/* MY PROPERTIES */}

            <div style={sectionStyle}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                }}>
                    <h2>My Properties ({myProperties.length})</h2>

                    <button
                        onClick={() => navigate('/add-property')}
                        style={{
                            ...buttonStyle,
                            background: '#1c2922'
                        }}
                    >
                        + Add Property
                    </button>
                </div>

                <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Manage the properties you have posted.
                </p>

                {propertiesLoading && <p>Loading your properties...</p>}

                {!propertiesLoading && myProperties.length === 0 && (
                    <p style={{ color: '#64748b', marginTop: '15px' }}>
                        You haven't posted any properties yet.
                    </p>
                )}

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '20px',
                    marginTop: '20px'
                }}>
                    {myProperties.map((property) => (
                        <div key={property.id} style={cardStyle}>
                            <h3>{property.title}</h3>

                            <p style={{ color: '#64748b', marginTop: '8px' }}>
                                📍 {property.location}
                            </p>

                            <p style={{ marginTop: '8px' }}>
                                <strong>Type:</strong> {property.property_type}
                            </p>

                            <p>
                                <strong>Listing:</strong> {getListingLabel(property.listing_type)}
                            </p>

                            <p>
                                <strong>Availability:</strong>{' '}
                                {property.is_available ? 'Available' : 'Unavailable'}
                            </p>

                            <button
                                onClick={() => navigate(`/edit-property/${property.id}`)}
                                style={{
                                    ...buttonStyle,
                                    marginTop: '12px',
                                    background: '#2563eb'
                                }}
                            >
                                Edit Property
                            </button>

                            <button
                                onClick={() => handleDeleteProperty(property.id)}
                                style={{
                                    ...buttonStyle,
                                    marginTop: '10px',
                                    marginLeft: '8px',
                                    background: '#dc2626'
                                }}
                            >
                                Delete Property
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <hr style={{
                margin: '40px 0',
                border: 'none',
                borderTop: '1px solid #e2e8f0'
            }} />

            {/* MY FAVOURITES */}

            <div style={sectionStyle}>
                <h2>My Favourite Properties ({favourites.length})</h2>

                {favouritesLoading && <p>Loading favourites...</p>}

                {!favouritesLoading && favourites.length === 0 && (
                    <p style={{ color: '#64748b', marginTop: '15px' }}>
                        You haven't saved any favourite properties yet.
                    </p>
                )}

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '20px',
                    marginTop: '20px'
                }}>
                    {favourites.map((favourite) => (
                        <div key={favourite.id} style={cardStyle}>
                            <h3>{favourite.property_title}</h3>

                            <button
                                onClick={() => navigate(`/properties/${favourite.property}`)}
                                style={{
                                    ...buttonStyle,
                                    marginTop: '12px',
                                    background: '#315f9f'
                                }}
                            >
                                View Property
                            </button>

                            <button
                                onClick={() => handleRemoveFavourite(favourite.id)}
                                style={{
                                    ...buttonStyle,
                                    marginTop: '10px',
                                    marginLeft: '8px',
                                    background: '#dc2626'
                                }}
                            >
                                Remove Favourite
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <button
                onClick={() => navigate('/')}
                style={{
                    ...buttonStyle,
                    marginTop: '35px',
                    background: '#1c2922'
                }}
            >
                Back to Home
            </button>
        </div>
    );
}

export default CustomerDashboard;
