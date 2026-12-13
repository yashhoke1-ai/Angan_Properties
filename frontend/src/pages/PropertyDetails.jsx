
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  BedDouble,
  Bath,
  Home,
  Tag,
  Ruler,
  CheckCircle,
  XCircle,
  Star,
  Pencil,
  Trash2,
  Save,
  X,
} from 'lucide-react';

import { Helmet } from 'react-helmet-async';

import PropertyMap from '../components/PropertyMap';

function PropertyDetails({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);

  // CUSTOMER PROFILE STATE
  const [customerProfile, setCustomerProfile] = useState(null);
  const [customerProfileLoading, setCustomerProfileLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState('');
  const [enquiryError, setEnquiryError] = useState('');
  const [loginRequired, setLoginRequired] = useState(false);

  // IMAGE GALLERY STATE
  const [activeImage, setActiveImage] = useState(0);

  // PROPERTY REVIEWS STATE
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({
    average_rating: 0,
    total_reviews: 0,
  });

  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  // EDIT AND DELETE REVIEW STATES
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editReviewRating, setEditReviewRating] = useState(0);
  const [editReviewComment, setEditReviewComment] = useState('');
  const [reviewActionLoading, setReviewActionLoading] = useState(false);
  const [reviewActionError, setReviewActionError] = useState('');

  // FETCH REVIEWS
  const fetchReviews = async () => {
    try {
      const [reviewsResponse, summaryResponse] = await Promise.all([
        api.get(`bookings/properties/${id}/reviews/`),
        api.get(`bookings/properties/${id}/review-summary/`),
      ]);

      setReviews(reviewsResponse.data);
      setReviewSummary(summaryResponse.data);

    } catch (err) {
      console.error('Review loading error:', err);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [id]);

  // SUBMIT NEW REVIEW
  const handleSubmitReview = async (e) => {
    e.preventDefault();

    setReviewError('');
    setReviewSuccess('');

    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a rating between 1 and 5.');
      return;
    }

    setReviewSubmitting(true);

    try {
      await api.post(`bookings/properties/${id}/reviews/`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });

      setReviewSuccess('Your review has been submitted successfully!');
      setReviewComment('');
      setReviewRating(0);

      await fetchReviews();
    } catch (err) {
      console.error('Review submission error:', err);

      if (err.response?.status === 401 || err.response?.status === 403) {
        setReviewError('Please log in to submit a review.');
      } else {
        setReviewError(
          err.response?.data?.error ||
          err.response?.data?.rating?.[0] ||
          'Unable to submit your review. Please try again.'
        );
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  // START EDITING A REVIEW
  const handleEditReview = (review) => {
    setEditingReviewId(review.id);
    setEditReviewRating(review.rating);
    setEditReviewComment(review.comment || '');
    setReviewActionError('');
  };

  // CANCEL REVIEW EDITING
  const handleCancelEdit = () => {
    setEditingReviewId(null);
    setEditReviewRating(0);
    setEditReviewComment('');
    setReviewActionError('');
  };

  // SAVE UPDATED REVIEW
  const handleUpdateReview = async (reviewId) => {
    if (editReviewRating < 1 || editReviewRating > 5) {
      setReviewActionError('Please select a rating between 1 and 5.');
      return;
    }

    setReviewActionLoading(true);
    setReviewActionError('');

    try {
      await api.patch(
        `bookings/properties/${id}/reviews/${reviewId}/`,
        {
          rating: editReviewRating,
          comment: editReviewComment.trim(),
        }
      );

      setEditingReviewId(null);
      setEditReviewRating(0);
      setEditReviewComment('');

      await fetchReviews();
    } catch (err) {
      console.error('Review update error:', err);

      setReviewActionError(
        err.response?.data?.detail ||
        'Unable to update your review. Please try again.'
      );
    } finally {
      setReviewActionLoading(false);
    }
  };

  // DELETE REVIEW
  const handleDeleteReview = async (reviewId) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this review?'
    );

    if (!confirmed) return;

    setReviewActionLoading(true);
    setReviewActionError('');

    try {
      await api.delete(
        `bookings/properties/${id}/reviews/${reviewId}/`
      );

      if (editingReviewId === reviewId) {
        handleCancelEdit();
      }

      await fetchReviews();
    } catch (err) {
      console.error('Review deletion error:', err);

      setReviewActionError(
        err.response?.data?.detail ||
        'Unable to delete your review. Please try again.'
      );
    } finally {
      setReviewActionLoading(false);
    }
  };

  // FETCH PROPERTY DETAILS AND Custmor PROFILE
  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const response = await api.get(`properties/${id}/`);

        setProperty(response.data);
        setActiveImage(0);
        // SAVE CUSTOMER-SPECIFIC RECENTLY VIEWED PROPERTY
        try {
          const historyKey = user?.id
            ? `angan_recently_viewed_${user.id}`
            : 'angan_recently_viewed_guest';

          const viewedProperties = JSON.parse(
            localStorage.getItem(historyKey) || '[]'
          );

          const currentProperty = {
            id: response.data.id,
            title: response.data.title,
            location: response.data.location,
            listing_type: response.data.listing_type,
            property_type: response.data.property_type,
            rent: response.data.rent,
            sale_price: response.data.sale_price,
            area_sqft: response.data.area_sqft,
            bedrooms: response.data.bedrooms,
            bathrooms: response.data.bathrooms,
            image: response.data.images?.[0]?.image || null,
            viewedAt: new Date().toISOString()
          };

          const updatedHistory = [
            currentProperty,
            ...viewedProperties.filter(
              (item) => item.id !== currentProperty.id
            )
          ].slice(0, 5);

          localStorage.setItem(
            historyKey,
            JSON.stringify(updatedHistory)
          );
        } catch (historyError) {
          console.error(
            'Recently viewed history error:',
            historyError
          );
        }
        // FETCH CUSTOMER PROFILE
        if (response.data.owner) {
          setCustomerProfileLoading(true);

          try {
            const customerResponse = await api.get(
              `accounts/customers/${response.data.owner}/`
            );

            setCustomerProfile(customerResponse.data);
          } catch (customerError) {
            console.error('Customer profile loading error:', customerError);
            setCustomerProfile(null);
          } finally {
            setCustomerProfileLoading(false);
          }
        }

      } catch (err) {
        console.error('Property details error:', err);
        setError('Unable to load property details.');
      } finally {
        setLoading(false);
      }
    };

    setCustomerProfile(null);
    fetchProperty();
  }, [id, user?.id]);

  // SUBMIT ENQUIRY
  const handleSubmitEnquiry = async (e) => {
    e.preventDefault();

    setEnquiryError('');
    setEnquirySuccess('');
    setLoginRequired(false);

    if (!property.is_available) {
      setEnquiryError('This property is currently unavailable.');
      return;
    }

    setSubmitting(true);

    try {
      await api.post('bookings/rental-requests/', {
        property: property.id,
        message: message.trim(),
      });

      setEnquirySuccess(
        'Your enquiry has been sent successfully! You can track its status in My Property Enquiries.'
      );

      setMessage('');
    } catch (err) {
      console.error('Enquiry submission error:', err);

      if (err.response?.status === 401) {
        setLoginRequired(true);
        setEnquiryError('Please log in to send an enquiry.');
      } else if (err.response?.status === 403) {
        setEnquiryError(
          'You need to log in to send an enquiry. If you are already logged in, please refresh the page and try again.'
        );
        setLoginRequired(true);
      } else {
        const errorMessage =
          err.response?.data?.error ||
          'Unable to send your enquiry. Please try again.';

        setEnquiryError(errorMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 0' }}>
        <p>Loading property details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '60px 0' }}>
        <p style={{ color: 'red' }}>{error}</p>
        <button onClick={() => navigate('/')}>
          Back to Home
        </button>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container" style={{ padding: '60px 0' }}>
        <p>Property not found.</p>
        <button onClick={() => navigate('/')}>
          Back to Home
        </button>
      </div>
    );
  }

  // PROPERTY IMAGES
  const propertyImages = property.images?.length
    ? property.images.map((item) => item.image).filter(Boolean)
    : [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200',
    ];

  const currentImage = propertyImages[activeImage] || propertyImages[0];

  const previousImage = () => {
    setActiveImage((current) =>
      current === 0 ? propertyImages.length - 1 : current - 1
    );
  };

  const nextImage = () => {
    setActiveImage((current) =>
      current === propertyImages.length - 1 ? 0 : current + 1
    );
  };

  const isPlot = property.property_type === 'plot';
  const isSale = property.listing_type === 'sale';

  const propertyTypeLabel = {
    apartment: 'Apartment',
    house: 'House',
    villa: 'Villa',
    room: 'Room',
    pg: 'PG',
    plot: 'Plot',
    commercial: 'Commercial',
  };

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('en-IN');

  // RATING BREAKDOWN CALCULATIONS
  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter(
      (review) => Number(review.rating) === star
    ).length;

    const percentage = reviews.length
      ? (count / reviews.length) * 100
      : 0;

    return {
      star,
      count,
      percentage,
    };
  });

  const seoTitle = `${property.title} ${isSale ? 'for Sale' : 'for Rent'} in ${property.location} | Angan Properties`;

  const seoDescription = (
    property.description ||
    `${property.title} available ${isSale ? 'for sale' : 'for rent'} in ${property.location}. Explore property details, pricing, photos and contact the customer on Angan Properties.`
  ).replace(/\s+/g, ' ').slice(0, 160);

  return (
    <>
      <Helmet>
        <title>{seoTitle}</title>

        <meta name="description" content={seoDescription} />

        <meta
          name="keywords"
          content={`${property.title}, ${property.property_type}, ${property.location}, property for ${isSale ? 'sale' : 'rent'}, Angan Properties`}
        />

        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Angan Properties" />
        <meta property="og:image" content={currentImage} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <meta name="twitter:image" content={currentImage} />
      </Helmet>

      <div className="property-details-page">
        <div className="container" style={{ padding: '35px 0 60px' }}>

          {/* BACK BUTTON */}
          <button
            onClick={() => navigate(-1)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              border: '1px solid #dce3ec',
              borderRadius: '8px',
              background: '#fff',
              color: '#315f9f',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          {/* PROPERTY HEADING */}
          <div style={{ marginTop: '28px', marginBottom: '22px' }}>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '12px',
            }}>
              <span style={{
                background: '#eaf1fb',
                color: '#315f9f',
                padding: '6px 13px',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: '600',
              }}>
                {propertyTypeLabel[property.property_type] ||
                  property.property_type}
              </span>

              <span style={{
                background: isSale ? '#fff3df' : '#e8f7ef',
                color: isSale ? '#b66a00' : '#218653',
                padding: '6px 13px',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: '600',
              }}>
                {isSale ? 'For Sale' : 'For Rent'}
              </span>
            </div>

            <h1 style={{
              color: '#243b53',
              fontSize: 'clamp(26px, 4vw, 36px)',
              marginBottom: '10px',
            }}>
              {property.title}
            </h1>

            <p style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              color: '#64748b',
            }}>
              <MapPin size={18} />
              {property.location}
            </p>

            {/* QUICK PROPERTY RATING */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              marginTop: '12px',
              padding: '9px 14px',
              background: '#fff8e8',
              border: '1px solid #f5dca5',
              borderRadius: '8px',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}>
                <Star
                  size={21}
                  fill="#f5a623"
                  color="#f5a623"
                />

                <strong style={{
                  color: '#243b53',
                  fontSize: '17px',
                }}>
                  {Number(reviewSummary.average_rating || 0).toFixed(1)}
                </strong>
              </div>

              <span style={{
                color: '#64748b',
                fontSize: '14px',
              }}>
                ({reviewSummary.total_reviews} reviews)
              </span>
            </div>
          </div>

          {/* PROPERTY IMAGE GALLERY */}
          <div style={{ marginBottom: '28px' }}>
            <div style={{
              position: 'relative',
              width: '100%',
              height: 'clamp(240px, 45vw, 480px)',
              borderRadius: '16px',
              overflow: 'hidden',
              background: '#edf1f5',
            }}>
              <img
                src={currentImage}
                alt={`${property.title} - Image ${activeImage + 1}`}
                fetchPriority="high"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />

              {propertyImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous image"
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '15px',
                      transform: 'translateY(-50%)',
                      width: '42px',
                      height: '42px',
                      border: 'none',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.9)',
                      color: '#315f9f',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowLeft size={22} />
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next image"
                    style={{
                      position: 'absolute',
                      top: '50%',
                      right: '15px',
                      transform: 'translateY(-50%)',
                      width: '42px',
                      height: '42px',
                      border: 'none',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.9)',
                      color: '#315f9f',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowRight size={22} />
                  </button>

                  <span style={{
                    position: 'absolute',
                    bottom: '15px',
                    right: '15px',
                    background: 'rgba(0,0,0,0.65)',
                    color: '#fff',
                    padding: '7px 12px',
                    borderRadius: '20px',
                    fontSize: '13px',
                  }}>
                    {activeImage + 1} / {propertyImages.length}
                  </span>
                </>
              )}
            </div>

            {/* IMAGE THUMBNAILS */}
            {propertyImages.length > 1 && (
              <div style={{
                display: 'flex',
                gap: '12px',
                overflowX: 'auto',
                padding: '14px 2px 5px',
              }}>
                {propertyImages.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`View image ${index + 1}`}
                    style={{
                      flex: '0 0 100px',
                      width: '100px',
                      height: '75px',
                      padding: 0,
                      border: activeImage === index
                        ? '3px solid #315f9f'
                        : '2px solid #dce3ec',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      background: '#edf1f5',
                    }}
                  >
                    <img
                      src={image}
                      alt={`Property thumbnail ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* MAIN DETAILS LAYOUT */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '25px',
            alignItems: 'start',
          }}>

            {/* LEFT: PROPERTY INFORMATION */}
            <div style={{
              background: '#fff',
              border: '1px solid #e8edf3',
              borderRadius: '14px',
              padding: '25px',
            }}>
              <h2 style={{
                color: '#243b53',
                fontSize: '22px',
                marginBottom: '22px',
              }}>
                Property Overview
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '20px',
              }}>
                <div>
                  <Home size={22} color="#315f9f" />
                  <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Property Type
                  </p>
                  <strong>
                    {propertyTypeLabel[property.property_type] ||
                      property.property_type}
                  </strong>
                </div>

                <div>
                  <Tag size={22} color="#315f9f" />
                  <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Purpose
                  </p>
                  <strong>{isSale ? 'Sale' : 'Rent'}</strong>
                </div>

                <div>
                  <Ruler size={22} color="#315f9f" />
                  <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Area
                  </p>
                  <strong>{property.area_sqft} sq. ft.</strong>
                </div>

                {!isPlot && (
                  <>
                    <div>
                      <BedDouble size={22} color="#315f9f" />
                      <p style={{ color: '#64748b', marginTop: '8px' }}>
                        Bedrooms
                      </p>
                      <strong>{property.bedrooms}</strong>
                    </div>

                    <div>
                      <Bath size={22} color="#315f9f" />
                      <p style={{ color: '#64748b', marginTop: '8px' }}>
                        Bathrooms
                      </p>
                      <strong>{property.bathrooms}</strong>
                    </div>
                  </>
                )}

                <div>
                  {property.is_available ? (
                    <CheckCircle size={22} color="#218653" />
                  ) : (
                    <XCircle size={22} color="#dc4444" />
                  )}
                  <p style={{ color: '#64748b', marginTop: '8px' }}>
                    Availability
                  </p>
                  <strong style={{
                    color: property.is_available ? '#218653' : '#dc4444',
                  }}>
                    {property.is_available ? 'Available' : 'Not Available'}
                  </strong>
                </div>
              </div>

              <hr style={{
                border: 0,
                borderTop: '1px solid #e8edf3',
                margin: '28px 0',
              }} />

              <h2 style={{
                color: '#243b53',
                fontSize: '22px',
                marginBottom: '15px',
              }}>
                About This Property
              </h2>

              <p style={{
                color: '#64748b',
                lineHeight: '1.8',
                whiteSpace: 'pre-line',
              }}>
                {property.description || 'No description available.'}
              </p>
            </div>

            {/* RIGHT: PRICE AND ENQUIRY CARD */}
            <div style={{
              background: '#fff',
              border: '1px solid #e8edf3',
              borderRadius: '14px',
              padding: '25px',
              boxShadow: '0 5px 20px rgba(0,0,0,0.04)',
            }}>
              <p style={{
                color: '#64748b',
                marginBottom: '10px',
              }}>
                {isSale ? 'Property Sale Price' : 'Monthly Rent'}
              </p>

              <h2 style={{
                color: '#315f9f',
                fontSize: '30px',
                marginBottom: '18px',
              }}>
                ₹{formatPrice(
                  isSale ? property.sale_price : property.rent
                )}
                {!isSale && (
                  <span style={{
                    fontSize: '14px',
                    color: '#64748b',
                    fontWeight: '400',
                  }}>
                    {' '}/ month
                  </span>
                )}
              </h2>

              <div style={{
                background: '#f5f8fc',
                borderRadius: '9px',
                padding: '15px',
                marginBottom: '18px',
              }}>
                <p style={{ color: '#64748b', fontSize: '14px' }}>
                  Interested in this property?
                </p>
                <p style={{
                  color: '#243b53',
                  fontWeight: '600',
                  marginTop: '5px',
                }}>
                  Send an enquiry to the customer who listed this property.
                </p>
              </div>

              {enquirySuccess && (
                <div style={{
                  background: '#e8f7ef',
                  color: '#218653',
                  padding: '13px',
                  borderRadius: '8px',
                  marginBottom: '18px',
                  lineHeight: '1.6',
                  fontSize: '14px',
                }}>
                  <strong>Success!</strong>
                  <p>{enquirySuccess}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/customer-dashboard')}
                    style={{
                      marginTop: '10px',
                      background: '#218653',
                      color: '#fff',
                      border: 'none',
                      padding: '9px 14px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    View My Enquiries
                  </button>
                </div>
              )}

              {enquiryError && (
                <div style={{
                  background: '#fff0f0',
                  color: '#c62828',
                  padding: '13px',
                  borderRadius: '8px',
                  marginBottom: '15px',
                  fontSize: '14px',
                  lineHeight: '1.5',
                }}>
                  {enquiryError}

                  {loginRequired && (
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      style={{
                        display: 'block',
                        marginTop: '10px',
                        background: '#315f9f',
                        color: '#fff',
                        border: 'none',
                        padding: '9px 14px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      Login
                    </button>
                  )}
                </div>
              )}

              {property.is_available ? (
                <form onSubmit={handleSubmitEnquiry}>
                  <label style={{
                    display: 'block',
                    color: '#243b53',
                    fontWeight: '600',
                    marginBottom: '9px',
                  }}>
                    Your Message
                  </label>

                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Hello, I am interested in this property. Please share more details."
                    rows={5}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #dce3ec',
                      borderRadius: '8px',
                      resize: 'vertical',
                      fontSize: '14px',
                      marginBottom: '15px',
                      boxSizing: 'border-box',
                    }}
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      width: '100%',
                      padding: '14px',
                      background: submitting ? '#94a3b8' : '#315f9f',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
                  </button>
                </form>
              ) : (
                <p style={{
                  color: '#dc4444',
                  fontWeight: '600',
                }}>
                  This property is currently unavailable for enquiries.
                </p>
              )}
            </div>

            {/* CUSTOMER PROFILE SECTION */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '24px',
                marginTop: '24px',
                gridColumn: '1 / -1',
              }}
            >
              <h2 style={{ marginBottom: '20px', color: '#243b53' }}>
                Listed By
              </h2>

              {customerProfileLoading ? (
                <p>Loading customer profile...</p>
              ) : customerProfile?.customer ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {customerProfile.customer.profile_photo ? (
                      <img
                        src={customerProfile.customer.profile_photo}
                        alt={customerProfile.customer.username}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '75px',
                          height: '75px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '75px',
                          height: '75px',
                          borderRadius: '50%',
                          background: '#e5e7eb',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '28px',
                          fontWeight: 'bold',
                          color: '#374151',
                        }}
                      >
                        {customerProfile.customer.username?.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div>
                      <h3 style={{ margin: '0 0 6px', color: '#243b53' }}>
                        {customerProfile.customer.username}
                      </h3>

                      <p style={{ margin: '0', color: '#6b7280' }}>
                        Customer on Angan Properties since{' '}
                        {new Date(customerProfile.member_since).toLocaleDateString(
                          'en-IN',
                          { month: 'long', year: 'numeric' }
                        )}
                      </p>

                      <p style={{ margin: '6px 0 0', color: '#6b7280' }}>
                        {customerProfile.total_properties} properties listed
                      </p>

                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${property.owner}`)}
                        style={{
                          marginTop: '12px',
                          padding: '10px 18px',
                          background: '#315f9f',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '7px',
                          cursor: 'pointer',
                          fontWeight: '600',
                        }}
                      >
                        View Customer Profile
                      </button>
                    </div>
                  </div>

                  {customerProfile.properties?.filter(
                    item => item.id !== property.id
                  ).length > 0 && (
                      <div style={{ marginTop: '24px' }}>
                        <h3 style={{ color: '#243b53' }}>
                          Other Properties Listed by This Customer
                        </h3>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '16px',
                            marginTop: '16px',
                          }}
                        >
                          {customerProfile.properties
                            .filter(item => item.id !== property.id)
                            .map(item => (
                              <div
                                key={item.id}
                                onClick={() => navigate(`/properties/${item.id}`)}
                                style={{
                                  border: '1px solid #e5e7eb',
                                  borderRadius: '10px',
                                  overflow: 'hidden',
                                  cursor: 'pointer',
                                }}
                              >
                                {item.image && (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                      width: '100%',
                                      height: '150px',
                                      objectFit: 'cover',
                                    }}
                                  />
                                )}

                                <div style={{ padding: '12px' }}>
                                  <h4 style={{ margin: '0 0 6px' }}>
                                    {item.title}
                                  </h4>

                                  <p style={{ margin: '0', color: '#6b7280' }}>
                                    <MapPin size={14} /> {item.location}
                                  </p>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                </>
              ) : (
                <p style={{ color: '#64748b' }}>
                  Customer profile is currently unavailable.
                </p>
              )}
            </div>

            {/* PROPERTY REVIEWS AND RATINGS */}
            <div style={{
              background: '#fff',
              border: '1px solid #e8edf3',
              borderRadius: '14px',
              padding: '25px',
              marginTop: '28px',
              gridColumn: '1 / -1',
            }}>
              <h2 style={{
                color: '#243b53',
                fontSize: '23px',
                marginBottom: '18px',
              }}>
                Customer Reviews
              </h2>

              {/* RATING SUMMARY */}
              <div style={{
                background: '#f5f8fc',
                borderRadius: '10px',
                padding: '20px',
                marginBottom: '25px',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}>
                  <span style={{
                    fontSize: '36px',
                    fontWeight: '700',
                    color: '#243b53',
                  }}>
                    {Number(reviewSummary.average_rating || 0).toFixed(1)}
                  </span>

                  <div>
                    <div style={{
                      display: 'flex',
                      color: '#f5a623',
                    }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={20}
                          fill={
                            star <= Math.round(reviewSummary.average_rating)
                              ? '#f5a623'
                              : 'none'
                          }
                          color="#f5a623"
                        />
                      ))}
                    </div>

                    <p style={{
                      color: '#64748b',
                      fontSize: '14px',
                      marginTop: '5px',
                    }}>
                      Based on {reviewSummary.total_reviews} reviews
                    </p>
                  </div>
                </div>

                {/* STAR RATING BREAKDOWN */}
                <div style={{
                  marginTop: '22px',
                  paddingTop: '18px',
                  borderTop: '1px solid #e2e8f0',
                }}>
                  {ratingBreakdown.map((item) => (
                    <div
                      key={item.star}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        marginBottom: '12px',
                      }}
                    >
                      <span style={{
                        width: '48px',
                        color: '#243b53',
                        fontSize: '14px',
                        fontWeight: '600',
                      }}>
                        {item.star} star
                      </span>

                      <div style={{
                        flex: 1,
                        height: '10px',
                        background: '#e2e8f0',
                        borderRadius: '10px',
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          width: `${item.percentage}%`,
                          height: '100%',
                          background: '#f5a623',
                          borderRadius: '10px',
                          transition: 'width 0.3s ease',
                        }} />
                      </div>

                      <span style={{
                        width: '25px',
                        textAlign: 'right',
                        color: '#64748b',
                        fontSize: '14px',
                      }}>
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* WRITE A REVIEW */}
              <h3 style={{
                color: '#243b53',
                marginBottom: '15px',
              }}>
                Write a Review
              </h3>

              <form onSubmit={handleSubmitReview}>
                <label style={{
                  display: 'block',
                  color: '#243b53',
                  fontWeight: '600',
                  marginBottom: '10px',
                }}>
                  Your Rating
                </label>

                <div style={{
                  display: 'flex',
                  gap: '8px',
                  marginBottom: '18px',
                }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: '3px',
                        cursor: 'pointer',
                      }}
                    >
                      <Star
                        size={30}
                        fill={star <= reviewRating ? '#f5a623' : 'none'}
                        color="#f5a623"
                      />
                    </button>
                  ))}
                </div>

                <label style={{
                  display: 'block',
                  color: '#243b53',
                  fontWeight: '600',
                  marginBottom: '9px',
                }}>
                  Your Experience
                </label>

                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this property..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #dce3ec',
                    borderRadius: '8px',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                    fontSize: '14px',
                    marginBottom: '15px',
                  }}
                />

                {reviewError && (
                  <p style={{
                    color: '#c62828',
                    background: '#fff0f0',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                  }}>
                    {reviewError}

                    {reviewError.includes('log in') && (
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        style={{
                          display: 'block',
                          marginTop: '8px',
                          padding: '8px 14px',
                          background: '#315f9f',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        Login
                      </button>
                    )}
                  </p>
                )}

                {reviewSuccess && (
                  <p style={{
                    color: '#218653',
                    background: '#e8f7ef',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                  }}>
                    {reviewSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  style={{
                    background: '#315f9f',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px 22px',
                    fontWeight: '600',
                    cursor: reviewSubmitting ? 'not-allowed' : 'pointer',
                    opacity: reviewSubmitting ? 0.7 : 1,
                  }}
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>

              <hr style={{
                border: 0,
                borderTop: '1px solid #e8edf3',
                margin: '28px 0',
              }} />

              {/* ALL REVIEWS */}
              <h3 style={{
                color: '#243b53',
                marginBottom: '20px',
              }}>
                All Reviews ({reviews.length})
              </h3>

              {/* REVIEW ACTION ERROR */}
              {reviewActionError && editingReviewId === null && (
                <p style={{
                  color: '#c62828',
                  background: '#fff0f0',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '15px',
                }}>
                  {reviewActionError}
                </p>
              )}

              {reviews.length === 0 ? (
                <p style={{ color: '#64748b' }}>
                  No reviews yet. Be the first to review this property!
                </p>
              ) : (
                <div>
                  {reviews.map((review) => {
                    const isOwnReview =
                      user?.id != null &&
                      Number(review.user_id) === Number(user.id);

                    const isEditing = editingReviewId === review.id;

                    return (
                      <div
                        key={review.id}
                        style={{
                          padding: '18px 0',
                          borderBottom: '1px solid #e8edf3',
                        }}
                      >
                        {/* REVIEW HEADER */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}>
                            <strong style={{ color: '#243b53' }}>
                              {review.user}
                            </strong>

                            {review.verified && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 8px',
                                background: '#e8f7ef',
                                color: '#218653',
                                borderRadius: '20px',
                                fontSize: '11px',
                                fontWeight: '600',
                              }}>
                                <CheckCircle size={13} />
                                Verified Enquiry
                              </span>
                            )}
                          </div>

                          <span style={{
                            color: '#64748b',
                            fontSize: '13px',
                          }}>
                            {new Date(review.created_at).toLocaleDateString('en-IN')}
                          </span>
                        </div>

                        {/* REVIEW STARS */}
                        {!isEditing && (
                          <div style={{
                            display: 'flex',
                            gap: '3px',
                            margin: '9px 0',
                          }}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={17}
                                fill={star <= review.rating ? '#f5a623' : 'none'}
                                color="#f5a623"
                              />
                            ))}
                          </div>
                        )}

                        {/* NORMAL REVIEW COMMENT */}
                        {!isEditing && review.comment && (
                          <p style={{
                            color: '#64748b',
                            lineHeight: '1.7',
                          }}>
                            {review.comment}
                          </p>
                        )}

                        {/* EDIT AND DELETE BUTTONS */}
                        {isOwnReview && !isEditing && (
                          <div style={{
                            display: 'flex',
                            gap: '10px',
                            marginTop: '14px',
                          }}>
                            <button
                              type="button"
                              onClick={() => handleEditReview(review)}
                              disabled={reviewActionLoading}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 14px',
                                background: '#eaf1fb',
                                color: '#315f9f',
                                border: 'none',
                                borderRadius: '7px',
                                cursor: reviewActionLoading ? 'not-allowed' : 'pointer',
                                fontWeight: '600',
                              }}
                            >
                              <Pencil size={15} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteReview(review.id)}
                              disabled={reviewActionLoading}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 14px',
                                background: '#fff0f0',
                                color: '#c62828',
                                border: 'none',
                                borderRadius: '7px',
                                cursor: reviewActionLoading ? 'not-allowed' : 'pointer',
                                fontWeight: '600',
                              }}
                            >
                              <Trash2 size={15} />
                              Delete
                            </button>
                          </div>
                        )}

                        {/* INLINE EDIT FORM */}
                        {isEditing && (
                          <div style={{
                            marginTop: '15px',
                            padding: '18px',
                            background: '#f5f8fc',
                            borderRadius: '10px',
                          }}>
                            <h4 style={{
                              color: '#243b53',
                              marginBottom: '12px',
                            }}>
                              Edit Your Review
                            </h4>

                            <label style={{
                              display: 'block',
                              color: '#243b53',
                              fontWeight: '600',
                              marginBottom: '10px',
                            }}>
                              Update Rating
                            </label>

                            <div style={{
                              display: 'flex',
                              gap: '8px',
                              marginBottom: '18px',
                            }}>
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setEditReviewRating(star)}
                                  aria-label={`Change rating to ${star} stars`}
                                  style={{
                                    border: 'none',
                                    background: 'transparent',
                                    padding: '3px',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Star
                                    size={28}
                                    fill={
                                      star <= editReviewRating
                                        ? '#f5a623'
                                        : 'none'
                                    }
                                    color="#f5a623"
                                  />
                                </button>
                              ))}
                            </div>

                            <label style={{
                              display: 'block',
                              color: '#243b53',
                              fontWeight: '600',
                              marginBottom: '9px',
                            }}>
                              Update Comment
                            </label>

                            <textarea
                              value={editReviewComment}
                              onChange={(e) =>
                                setEditReviewComment(e.target.value)
                              }
                              placeholder="Update your experience..."
                              rows={4}
                              style={{
                                width: '100%',
                                padding: '12px',
                                border: '1px solid #dce3ec',
                                borderRadius: '8px',
                                resize: 'vertical',
                                boxSizing: 'border-box',
                                fontSize: '14px',
                                marginBottom: '12px',
                              }}
                            />

                            {reviewActionError && (
                              <p style={{
                                color: '#c62828',
                                background: '#fff0f0',
                                padding: '10px',
                                borderRadius: '7px',
                                marginBottom: '12px',
                              }}>
                                {reviewActionError}
                              </p>
                            )}

                            <div style={{
                              display: 'flex',
                              gap: '10px',
                              flexWrap: 'wrap',
                            }}>
                              <button
                                type="button"
                                onClick={() => handleUpdateReview(review.id)}
                                disabled={reviewActionLoading}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '7px',
                                  padding: '10px 16px',
                                  background: '#315f9f',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: '7px',
                                  cursor: reviewActionLoading ? 'not-allowed' : 'pointer',
                                  fontWeight: '600',
                                  opacity: reviewActionLoading ? 0.7 : 1,
                                }}
                              >
                                <Save size={16} />
                                {reviewActionLoading ? 'Saving...' : 'Save Changes'}
                              </button>

                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                disabled={reviewActionLoading}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '7px',
                                  padding: '10px 16px',
                                  background: '#e2e8f0',
                                  color: '#334155',
                                  border: 'none',
                                  borderRadius: '7px',
                                  cursor: reviewActionLoading ? 'not-allowed' : 'pointer',
                                  fontWeight: '600',
                                }}
                              >
                                <X size={16} />
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          {/* PROPERTY LOCATION MAP */}
          <div style={{
            marginTop: '30px',
            background: '#ffffff',
            border: '1px solid #e8edf3',
            borderRadius: '14px',
            padding: '25px',
          }}>
            <h2 style={{
              color: '#243b53',
              fontSize: '22px',
              marginBottom: '10px',
            }}>
              Property Location
            </h2>

            <p style={{
              color: '#64748b',
              marginBottom: '18px',
            }}>
              {property.location}
            </p>

            {property.latitude != null &&
              property.latitude !== '' &&
              property.longitude != null &&
              property.longitude !== '' ? (
              <PropertyMap properties={[property]} />
            ) : (
              <p style={{
                padding: '25px',
                background: '#f8fafc',
                borderRadius: '8px',
                color: '#64748b',
                textAlign: 'center',
              }}>
                Map location is not available for this property.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default PropertyDetails;
