
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Helmet } from 'react-helmet-async';
import './CustomerProfile.css';
import {
  ArrowLeft,
  MapPin,
  BedDouble,
  Bath,
  Home,
  CalendarDays,
  Building2,
} from 'lucide-react';

function CustomerProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [customerProfile, setCustomerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedFilter, setSelectedFilter] = useState('all');

  // FETCH PUBLIC CUSTOMER PROFILE
  useEffect(() => {
    const fetchCustomerProfile = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get(
          `accounts/customers/${userId}/`
        );

        setCustomerProfile(response.data);
      } catch (err) {
        console.error('Customer profile error:', err);

        setError(
          err.response?.data?.error ||
          'Unable to load customer profile.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="customer-profile-page">
        <div className="customer-profile-container">
          <div className="customer-profile-loading">
            <span className="customer-profile-loader" />
            <p>Loading customer profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !customerProfile) {
    return (
      <div className="customer-profile-page">
        <div className="customer-profile-container">
          <div className="customer-profile-error">
            <Building2 size={32} />
            <h2>Profile Unavailable</h2>
            <p>{error || 'Customer profile not found.'}</p>

            <button
              type="button"
              className="customer-profile-back"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={17} />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }


  const customer = customerProfile.customer;

  const properties = customerProfile.properties || [];

  const filteredProperties = properties.filter((property) => {
    if (selectedFilter === 'all') return true;

    return property.listing_type === selectedFilter;
  });

  const rentCount = properties.filter(
    property => property.listing_type === 'rent'
  ).length;

  const saleCount = properties.filter(
    property => property.listing_type === 'sale'
  ).length;

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('en-IN');


  const seoTitle = `${customer.username} | Customer Profile | Angan Properties`;

  const seoDescription = `Explore properties listed by ${customer.username} on Angan Properties. Browse properties available for sale and rent.`
    .slice(0, 160);

  const profileImage = customer.profile_photo || '';

  return (
    <>
      <Helmet>
        <title>{seoTitle}</title>

        <meta name="description" content={seoDescription} />

        <meta
          name="keywords"
          content={`${customer.username}, customer properties, properties for sale, properties for rent, Angan Properties`}
        />

        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content="Angan Properties" />

        {profileImage && (
          <meta property="og:image" content={profileImage} />
        )}

        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />

        {profileImage && (
          <meta name="twitter:image" content={profileImage} />
        )}
      </Helmet>

      <div style={{
        background: '#f5f8fc',
        minHeight: '100vh',
        padding: '35px 0 60px',
      }}>
        <div className="container">

          {/* PREMIUM BACK BUTTON */}
          <button
            className="customer-profile-back"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={17} />
            Back
          </button>

          {/* PREMIUM CUSTOMER HEADER */}
          <section className="customer-profile-header">
            <div className="customer-profile-identity">
              {customer.profile_photo ? (
                <img
                  className="customer-profile-avatar"
                  src={customer.profile_photo}
                  alt={customer.username}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="customer-profile-avatar customer-profile-avatar-fallback">
                  {customer.username?.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <span className="dashboard-eyebrow">ANGAN COMMUNITY</span>

                <h1 className="customer-profile-name">
                  {customer.username}
                </h1>

                <p className="customer-profile-member">
                  <CalendarDays size={16} />

                  Member since{' '}
                  {new Date(customerProfile.member_since).toLocaleDateString(
                    'en-IN',
                    { month: 'long', year: 'numeric' }
                  )}
                </p>

                <span className="customer-profile-badge">
                  Angan Properties Customer
                </span>
              </div>
            </div>

            {/* CUSTOMER STATISTICS */}
            <div className="customer-profile-stats">
              <div className="customer-profile-stat">
                <div className="customer-profile-stat-icon">
                  <Building2 size={22} />
                </div>

                <h2>{customerProfile.total_properties}</h2>
                <p>Total Properties</p>
              </div>

              <div className="customer-profile-stat">
                <div className="customer-profile-stat-icon">
                  <Home size={22} />
                </div>

                <h2>{saleCount}</h2>
                <p>For Sale</p>
              </div>

              <div className="customer-profile-stat">
                <div className="customer-profile-stat-icon">
                  <Building2 size={22} />
                </div>

                <h2>{rentCount}</h2>
                <p>For Rent</p>
              </div>
            </div>
          </section>


          {/* PREMIUM CUSTOMER PROPERTIES */}
          <section className="customer-profile-listings">
            <div className="customer-profile-section-heading">
              <div>
                <span className="customer-profile-eyebrow">PROPERTY COLLECTION</span>
                <h2>Properties listed by {customer.username}</h2>
                <p>{properties.length} properties listed</p>
              </div>
            </div>

            {/* PROPERTY FILTERS */}
            <div className="customer-profile-filters">
              {[
                { value: 'all', label: 'All Properties' },
                { value: 'sale', label: 'For Sale' },
                { value: 'rent', label: 'For Rent' },
              ].map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setSelectedFilter(filter.value)}
                  className={`customer-profile-filter ${selectedFilter === filter.value ? 'active' : ''
                    }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* PROPERTY GRID */}
            {filteredProperties.length === 0 ? (
              <div className="customer-profile-empty">
                <Building2 size={30} />
                <h3>No properties found</h3>
                <p>No properties are currently listed in this category.</p>
              </div>
            ) : (
              <div className="customer-profile-property-grid">
                {filteredProperties.map((property) => (
                  <article
                    key={property.id}
                    className="customer-profile-property-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/properties/${property.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/properties/${property.id}`);
                      }
                    }}
                  >
                    <div className="customer-profile-property-image">
                      <img
                        src={
                          property.image ||
                          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'
                        }
                        alt={property.title}
                        loading="lazy"
                        decoding="async"
                      />

                      <span
                        className={`customer-profile-listing-badge ${property.listing_type === 'sale'
                          ? 'customer-profile-listing-sale'
                          : 'customer-profile-listing-rent'
                          }`}
                      >
                        {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
                      </span>
                    </div>

                    <div className="customer-profile-property-content">
                      <h3>{property.title}</h3>

                      <p className="customer-profile-property-location">
                        <MapPin size={15} />
                        {property.location}
                      </p>

                      {property.property_type !== 'plot' && (
                        <div className="customer-profile-property-features">
                          <span>
                            <BedDouble size={16} />
                            {property.bedrooms} Beds
                          </span>

                          <span>
                            <Bath size={16} />
                            {property.bathrooms} Baths
                          </span>
                        </div>
                      )}

                      <div className="customer-profile-property-price">
                        ₹
                        {formatPrice(
                          property.listing_type === 'sale'
                            ? property.sale_price
                            : property.rent
                        )}

                        {property.listing_type === 'rent' && (
                          <small> / month</small>
                        )}
                      </div>

                      <p
                        className={`customer-profile-availability ${property.is_available
                          ? 'customer-profile-available'
                          : 'customer-profile-unavailable'
                          }`}
                      >
                        {property.is_available ? 'Available' : 'Not Available'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

        </div>
      </div>
    </>
  );
}

export default CustomerProfile;
