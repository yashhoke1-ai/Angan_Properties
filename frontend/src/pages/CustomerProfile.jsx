
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Helmet } from 'react-helmet-async';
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
      <div className="container" style={{ padding: '60px 0' }}>
        <p>Loading customer profile...</p>
      </div>
    );
  }

  if (error || !customerProfile) {
    return (
      <div className="container" style={{ padding: '60px 0' }}>
        <p style={{ color: '#dc2626' }}>
          {error || 'Customer profile not found.'}
        </p>

        <button onClick={() => navigate('/')}>
          Back to Home
        </button>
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

          {/* BACK BUTTON */}
          <button
            onClick={() => navigate(-1)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 17px',
              border: '1px solid #dce3ec',
              borderRadius: '8px',
              background: '#fff',
              color: '#315f9f',
              cursor: 'pointer',
              fontWeight: '600',
              marginBottom: '25px',
            }}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          {/* CUSTOMER HEADER */}
          <div style={{
            background: '#fff',
            border: '1px solid #e5eaf0',
            borderRadius: '15px',
            padding: '30px',
            marginBottom: '30px',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '22px',
              flexWrap: 'wrap',
            }}>
              {customer.profile_photo ? (
                <img
                  src={customer.profile_photo}
                  alt={customer.username}
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <div style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  background: '#eaf1fb',
                  color: '#315f9f',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '38px',
                  fontWeight: '700',
                }}>
                  {customer.username?.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h1 style={{
                  color: '#243b53',
                  fontSize: '28px',
                  margin: '0 0 10px',
                }}>
                  {customer.username}
                </h1>

                <p style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  color: '#64748b',
                  margin: 0,
                }}>
                  <CalendarDays size={17} />

                  Member since{' '}
                  {new Date(customerProfile.member_since).toLocaleDateString(
                    'en-IN',
                    { month: 'long', year: 'numeric' }
                  )}
                </p>

                <span style={{
                  display: 'inline-block',
                  marginTop: '12px',
                  background: '#e8f7ef',
                  color: '#218653',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: '600',
                }}>
                  Angan Properties Customer
                </span>
              </div>
            </div>

            {/* CUSTOMER STATISTICS */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '15px',
              marginTop: '30px',
            }}>
              {[
                {
                  label: 'Total Properties',
                  value: customerProfile.total_properties,
                  icon: <Building2 size={22} />,
                },
                {
                  label: 'For Sale',
                  value: saleCount,
                  icon: <Home size={22} />,
                },
                {
                  label: 'For Rent',
                  value: rentCount,
                  icon: <Building2 size={22} />,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: '#f5f8fc',
                    borderRadius: '10px',
                    padding: '20px',
                  }}
                >
                  <div style={{ color: '#315f9f' }}>
                    {item.icon}
                  </div>

                  <h2 style={{
                    color: '#243b53',
                    fontSize: '26px',
                    margin: '10px 0 5px',
                  }}>
                    {item.value}
                  </h2>

                  <p style={{
                    color: '#64748b',
                    fontSize: '14px',
                    margin: 0,
                  }}>
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* CUSTOMER PROPERTIES */}
          <div style={{
            background: '#fff',
            border: '1px solid #e5eaf0',
            borderRadius: '15px',
            padding: '25px',
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '15px',
              marginBottom: '22px',
            }}>
              <div>
                <h2 style={{
                  color: '#243b53',
                  margin: '0 0 7px',
                }}>
                  Properties listed by {customer.username}
                </h2>

                <p style={{
                  color: '#64748b',
                  margin: 0,
                  fontSize: '14px',
                }}>
                  {properties.length} properties listed
                </p>
              </div>
            </div>

            {/* PROPERTY FILTERS */}
            <div style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '25px',
            }}>
              {[
                { value: 'all', label: 'All Properties' },
                { value: 'sale', label: 'For Sale' },
                { value: 'rent', label: 'For Rent' },
              ].map((filter) => (
                <button
                  key={filter.value}
                  onClick={() => setSelectedFilter(filter.value)}
                  style={{
                    padding: '9px 17px',
                    borderRadius: '7px',
                    border: '1px solid #315f9f',
                    background: selectedFilter === filter.value
                      ? '#315f9f'
                      : '#fff',
                    color: selectedFilter === filter.value
                      ? '#fff'
                      : '#315f9f',
                    cursor: 'pointer',
                    fontWeight: '600',
                  }}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* PROPERTY GRID */}
            {filteredProperties.length === 0 ? (
              <p style={{
                color: '#64748b',
                padding: '25px 0',
              }}>
                No properties found in this category.
              </p>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '22px',
              }}>
                {filteredProperties.map((property) => (
                  <div
                    key={property.id}
                    onClick={() => navigate(`/properties/${property.id}`)}
                    style={{
                      border: '1px solid #e5eaf0',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      background: '#fff',
                    }}
                  >
                    <div style={{
                      height: '190px',
                      background: '#eaf1fb',
                    }}>
                      <img
                        src={
                          property.image ||
                          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'
                        }
                        alt={property.title}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </div>

                    <div style={{ padding: '16px' }}>
                      <span style={{
                        display: 'inline-block',
                        background: property.listing_type === 'sale'
                          ? '#fff3df'
                          : '#e8f7ef',
                        color: property.listing_type === 'sale'
                          ? '#b66a00'
                          : '#218653',
                        padding: '5px 10px',
                        borderRadius: '15px',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}>
                        {property.listing_type === 'sale'
                          ? 'For Sale'
                          : 'For Rent'}
                      </span>

                      <h3 style={{
                        color: '#243b53',
                        margin: '12px 0 8px',
                        fontSize: '18px',
                      }}>
                        {property.title}
                      </h3>

                      <p style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        color: '#64748b',
                        fontSize: '13px',
                        marginBottom: '12px',
                      }}>
                        <MapPin size={15} />
                        {property.location}
                      </p>

                      {property.property_type !== 'plot' && (
                        <div style={{
                          display: 'flex',
                          gap: '15px',
                          color: '#64748b',
                          fontSize: '13px',
                          marginBottom: '14px',
                        }}>
                          <span>
                            <BedDouble size={15} />{' '}
                            {property.bedrooms} Beds
                          </span>

                          <span>
                            <Bath size={15} />{' '}
                            {property.bathrooms} Baths
                          </span>
                        </div>
                      )}

                      <h3 style={{
                        color: '#315f9f',
                        margin: 0,
                        fontSize: '20px',
                      }}>
                        ₹{formatPrice(
                          property.listing_type === 'sale'
                            ? property.sale_price
                            : property.rent
                        )}

                        {property.listing_type === 'rent' && (
                          <small style={{
                            fontSize: '12px',
                            color: '#64748b',
                            fontWeight: '400',
                          }}>
                            {' '}/ month
                          </small>
                        )}
                      </h3>

                      <p style={{
                        color: property.is_available
                          ? '#218653'
                          : '#dc2626',
                        fontSize: '13px',
                        fontWeight: '600',
                        marginTop: '12px',
                        marginBottom: 0,
                      }}>
                        {property.is_available
                          ? 'Available'
                          : 'Not Available'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}

export default CustomerProfile;
