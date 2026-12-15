
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowLeft,
  MapPin,
  BedDouble,
  Bath,
  Ruler,
  Send,
  UserRound,
  CheckCircle,
  AlertCircle,
  LogIn,
} from 'lucide-react';

import api from '../services/api';
import './PropertyEnquiry.css';

function PropertyEnquiry({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true);

        const response = await api.get(`properties/${id}/`);
        const propertyData = response.data;

        setProperty(propertyData);

        if (propertyData.owner) {
          try {
            const customerResponse = await api.get(
              `accounts/customers/${propertyData.owner}/`
            );

            setCustomer(customerResponse.data);
          } catch (customerError) {
            console.error('Could not load listing customer:', customerError);
          }
        }
      } catch (fetchError) {
        console.error('Could not load property:', fetchError);
        setError('Unable to load this property. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const isOwnProperty =
    user &&
    property &&
    Number(user.id) === Number(property.owner);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!user) {
      navigate('/login', {
        state: { from: `/properties/${id}/enquire` },
      });
      return;
    }

    if (isOwnProperty) {
      setError('You cannot send an enquiry about your own property.');
      return;
    }

    if (!message.trim()) {
      setError('Please enter a message before submitting.');
      return;
    }

    try {
      setSubmitting(true);

      await api.post('bookings/rental-requests/', {
        property: property.id,
        message: message.trim(),
      });

      setSuccess(true);
      setMessage('');
    } catch (submitError) {
      console.error('Enquiry submission failed:', submitError);

      if (
        submitError.response?.status === 401 ||
        submitError.response?.status === 403
      ) {
        setError('Please log in to send an enquiry.');
      } else {
        setError(
          submitError.response?.data?.detail ||
          submitError.response?.data?.message ||
          'Your enquiry could not be sent. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="enquiry-loading">
        Loading property details...
      </div>
    );
  }

  if (!property) {
    return (
      <div className="enquiry-error-page">
        <AlertCircle size={36} />
        <h2>Property unavailable</h2>
        <p>{error || 'This property could not be found.'}</p>
        <button onClick={() => navigate('/')} className="enquiry-back-button">
          Back to Home
        </button>
      </div>
    );
  }

  const propertyImage =
    property.images?.[0]?.image ||
    property.images?.[0]?.image_url ||
    property.image ||
    property.image_url ||
    '';

  const propertyLocation = [
    property.locality,
    property.city,
    property.state,
  ]
    .filter(Boolean)
    .join(', ');

  const formatPrice = (price) => {
    if (!price) return 'Price on request';

    return `₹${Number(price).toLocaleString('en-IN')}`;
  };

  return (
    <div className="property-enquiry-page">
      <Helmet>
        <title>Send Property Enquiry | Angan Properties</title>
        <meta
          name="description"
          content={`Send an enquiry about ${property.title || 'this property'} on Angan Properties.`}
        />
      </Helmet>

      <div className="enquiry-container">
        <button
          className="enquiry-back-link"
          onClick={() => navigate(`/properties/${id}`)}
        >
          <ArrowLeft size={18} />
          Back to Property
        </button>

        <div className="enquiry-page-heading">
          <span>ANGAN PROPERTIES</span>
          <h1>Make an Enquiry</h1>
          <p>
            Connect directly with the customer who listed this property.
          </p>
        </div>

        <div className="enquiry-layout">
          <section className="enquiry-form-card">
            {success ? (
              <div className="enquiry-success">
                <CheckCircle size={52} />
                <h2>Enquiry Sent Successfully</h2>
                <p>
                  Your message has been sent to the customer who listed this
                  property. You can follow the conversation from your
                  customer dashboard.
                </p>

                <button
                  className="enquiry-primary-button"
                  onClick={() => navigate('/customer-dashboard')}
                >
                  Go to My Dashboard
                </button>

                <button
                  className="enquiry-secondary-button"
                  onClick={() => navigate(`/properties/${id}`)}
                >
                  Back to Property
                </button>
              </div>
            ) : (
              <>
                <div className="enquiry-form-heading">
                  <h2>Tell us what you're looking for</h2>
                  <p>
                    Write a message to express your interest or ask questions
                    about the property.
                  </p>
                </div>

                {!user && (
                  <div className="enquiry-login-notice">
                    <LogIn size={20} />
                    <div>
                      <strong>Login required</strong>
                      <p>Please log in to send an enquiry.</p>
                    </div>
                  </div>
                )}

                {isOwnProperty && (
                  <div className="enquiry-login-notice">
                    <AlertCircle size={20} />
                    <div>
                      <strong>Your own listing</strong>
                      <p>You cannot enquire about a property you listed.</p>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="enquiry-error-message">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <label htmlFor="enquiry-message">
                    Your Message <span>*</span>
                  </label>

                  <textarea
                    id="enquiry-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Hello, I am interested in this property. Could you please share more details?"
                    rows={7}
                    maxLength={2000}
                    disabled={!user || isOwnProperty || submitting}
                    required
                  />

                  <div className="enquiry-character-count">
                    {message.length}/2000 characters
                  </div>

                  {user ? (
                    <button
                      type="submit"
                      className="enquiry-primary-button"
                      disabled={
                        submitting ||
                        isOwnProperty ||
                        !message.trim()
                      }
                    >
                      <Send size={17} />
                      {submitting ? 'Sending...' : 'Send Enquiry'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="enquiry-primary-button"
                      onClick={() =>
                        navigate('/login', {
                          state: { from: `/properties/${id}/enquire` },
                        })
                      }
                    >
                      <LogIn size={17} />
                      Login to Continue
                    </button>
                  )}
                </form>

                <p className="enquiry-privacy-note">
                  Your enquiry will only be visible to you and the customer
                  who listed this property.
                </p>
              </>
            )}
          </section>

          <aside className="enquiry-property-sidebar">
            <h3>Property Details</h3>

            <div className="enquiry-property-card">
              {propertyImage ? (
                <img
                  src={propertyImage}
                  alt={property.title || 'Property'}
                />
              ) : (
                <div className="enquiry-property-image-placeholder">
                  <UserRound size={34} />
                </div>
              )}

              <div className="enquiry-property-info">
                <span className="enquiry-property-type">
                  {property.listing_type || property.property_type || 'Property'}
                </span>

                <h4>{property.title}</h4>

                {propertyLocation && (
                  <p className="enquiry-property-location">
                    <MapPin size={15} />
                    {propertyLocation}
                  </p>
                )}

                <div className="enquiry-property-price">
                  {formatPrice(property.price)}
                  {String(property.listing_type || '').toLowerCase() === 'rent'
                    ? ' / month'
                    : ''}
                </div>

                <div className="enquiry-property-features">
                  {property.bedrooms != null && (
                    <span>
                      <BedDouble size={16} />
                      {property.bedrooms} Beds
                    </span>
                  )}

                  {property.bathrooms != null && (
                    <span>
                      <Bath size={16} />
                      {property.bathrooms} Baths
                    </span>
                  )}

                  {(property.area || property.area_sqft) && (
                    <span>
                      <Ruler size={16} />
                      {property.area || property.area_sqft} sq.ft.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="enquiry-listed-by">
              <span>LISTED BY</span>
              <h4>
                {customer?.full_name ||
                  customer?.username ||
                  customer?.user?.username ||
                  'Property Customer'}
              </h4>
              <p>
                Your enquiry will be sent directly to this customer.
              </p>
            </div>

            <button
              className="enquiry-view-property"
              onClick={() => navigate(`/properties/${id}`)}
            >
              View Full Property Details
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default PropertyEnquiry;
