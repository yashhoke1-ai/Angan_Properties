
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
import './PropertyDetails.css';

function PropertyDetails({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);

  // CUSTOMER PROFILE STATE
  const [customerProfile, setCustomerProfile] = useState(null);
  const [customerProfileLoading, setCustomerProfileLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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


          {/* PREMIUM BACK BUTTON */}
          <button
            type="button"
            className="details-back-button"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={17} />
            <span>Back to Properties</span>
          </button>

          {/* PREMIUM PROPERTY HEADING */}
          <section className="property-heading">
            <div className="property-heading-top">
              <div className="property-heading-badges">
                <span className="property-type-badge">
                  {propertyTypeLabel[property.property_type] ||
                    property.property_type}
                </span>

                <span className={`property-purpose-badge ${isSale ? 'sale' : 'rent'}`}>
                  {isSale ? 'For Sale' : 'For Rent'}
                </span>

                {property.is_available ? (
                  <span className="property-availability-badge available">
                    <span className="availability-dot" />
                    Available
                  </span>
                ) : (
                  <span className="property-availability-badge unavailable">
                    <span className="availability-dot" />
                    Unavailable
                  </span>
                )}
              </div>

              <div className="property-heading-rating">
                <Star size={17} fill="currentColor" />
                <strong>
                  {Number(reviewSummary.average_rating || 0).toFixed(1)}
                </strong>
                <span>
                  ({reviewSummary.total_reviews} reviews)
                </span>
              </div>
            </div>

            <h1 className="property-heading-title">
              {property.title}
            </h1>

            <p className="property-heading-location">
              <MapPin size={18} />
              {property.location}
            </p>

            <div className="property-heading-divider" />
          </section>


          {/* PREMIUM PROPERTY IMAGE GALLERY */}
          <section className="details-gallery">
            <div className="details-gallery-main">
              <img
                src={currentImage}
                alt={`${property.title} - Image ${activeImage + 1}`}
                fetchPriority="high"
                decoding="async"
              />

              <div className="gallery-image-overlay">
                <span>
                  {isSale ? 'EXCLUSIVE PROPERTY' : 'PROPERTY FOR RENT'}
                </span>
              </div>

              {propertyImages.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-control gallery-previous"
                    onClick={previousImage}
                    aria-label="Previous image"
                  >
                    <ArrowLeft size={22} />
                  </button>

                  <button
                    type="button"
                    className="gallery-control gallery-next"
                    onClick={nextImage}
                    aria-label="Next image"
                  >
                    <ArrowRight size={22} />
                  </button>

                  <div className="gallery-counter">
                    {String(activeImage + 1).padStart(2, '0')}
                    <span>/</span>
                    {String(propertyImages.length).padStart(2, '0')}
                  </div>
                </>
              )}
            </div>

            {propertyImages.length > 1 && (
              <div className="gallery-thumbnails">
                {propertyImages.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    className={`gallery-thumbnail ${activeImage === index ? 'active' : ''
                      }`}
                    onClick={() => setActiveImage(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={activeImage === index}
                  >
                    <img
                      src={image}
                      alt={`Property image ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>


          {/* MAIN DETAILS LAYOUT */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '25px',
            alignItems: 'start',
          }}>


            {/* LEFT: PREMIUM PROPERTY INFORMATION */}
            <div className="details-overview-card">
              <div className="details-section-heading">
                <span className="details-eyebrow">PROPERTY AT A GLANCE</span>
                <h2>Property Overview</h2>
              </div>

              <div className="details-specifications-grid">
                <div className="details-specification">
                  <div className="details-specification-icon">
                    <Home size={21} />
                  </div>
                  <div>
                    <span>Property Type</span>
                    <strong>
                      {propertyTypeLabel[property.property_type] ||
                        property.property_type}
                    </strong>
                  </div>
                </div>

                <div className="details-specification">
                  <div className="details-specification-icon">
                    <Tag size={21} />
                  </div>
                  <div>
                    <span>Purpose</span>
                    <strong>{isSale ? 'Sale' : 'Rent'}</strong>
                  </div>
                </div>

                <div className="details-specification">
                  <div className="details-specification-icon">
                    <Ruler size={21} />
                  </div>
                  <div>
                    <span>Built-up Area</span>
                    <strong>{property.area_sqft} sq. ft.</strong>
                  </div>
                </div>

                {!isPlot && (
                  <>
                    <div className="details-specification">
                      <div className="details-specification-icon">
                        <BedDouble size={21} />
                      </div>
                      <div>
                        <span>Bedrooms</span>
                        <strong>{property.bedrooms}</strong>
                      </div>
                    </div>

                    <div className="details-specification">
                      <div className="details-specification-icon">
                        <Bath size={21} />
                      </div>
                      <div>
                        <span>Bathrooms</span>
                        <strong>{property.bathrooms}</strong>
                      </div>
                    </div>
                  </>
                )}

                <div className="details-specification">
                  <div className="details-specification-icon">
                    {property.is_available ? (
                      <CheckCircle size={21} />
                    ) : (
                      <XCircle size={21} />
                    )}
                  </div>
                  <div>
                    <span>Availability</span>
                    <strong className={
                      property.is_available
                        ? 'details-availability-available'
                        : 'details-availability-unavailable'
                    }>
                      {property.is_available ? 'Available' : 'Not Available'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="details-overview-divider" />

              <div className="details-description-section">
                <span className="details-eyebrow">DISCOVER THE SPACE</span>
                <h2>About This Property</h2>

                <p>
                  {property.description || 'No description available.'}
                </p>
              </div>
            </div>


            {/* RIGHT: PREMIUM PRICE CARD */}
            <div className="details-price-card">
              <span className="details-price-label">
                {isSale ? 'Asking Price' : 'Monthly Rent'}
              </span>

              <div className="details-price-amount">
                {formatPrice(isSale ? property.sale_price : property.rent)}
                {!isSale && <span className="details-price-period"> / month</span>}
              </div>

              <div className="details-price-divider" />

              <div className="details-price-note">
                <CheckCircle size={17} />
                <span>
                  {property.is_available
                    ? 'This property is available'
                    : 'Currently unavailable'}
                </span>
              </div>

              {Number(user?.id) === Number(property.owner) ? (
                <button className="details-enquire-button" disabled>
                  This is Your Listing
                </button>
              ) : (
                <button
                  className="details-enquire-button"
                  disabled={!property.is_available}
                  onClick={() =>
                    navigate(`/properties/${property.id}/enquire`)
                  }
                >
                  {property.is_available ? 'Send Enquiry' : 'Currently Unavailable'}
                  {property.is_available && <ArrowRight size={18} />}
                </button>
              )}

              <p className="details-price-disclaimer">
                Connect directly with the customer who listed this property.
              </p>
            </div>


            {/* PREMIUM CUSTOMER PROFILE SECTION */}
            <section className="details-customer-section">
              <div className="details-section-heading">
                <span className="details-eyebrow">THE PROPERTY LISTING</span>
                <h2>Listed By</h2>
              </div>

              {customerProfileLoading ? (
                <p className="details-profile-message">
                  Loading customer profile...
                </p>
              ) : customerProfile?.customer ? (
                <>
                  <div className="details-customer-profile">
                    <div className="details-customer-identity">
                      {customerProfile.customer.profile_photo ? (
                        <img
                          className="details-customer-avatar"
                          src={customerProfile.customer.profile_photo}
                          alt={customerProfile.customer.username}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="details-customer-avatar details-customer-avatar-placeholder">
                          {customerProfile.customer.username?.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="details-customer-info">
                        <span className="details-customer-label">
                          PROPERTY LISTED BY
                        </span>

                        <h3>{customerProfile.customer.username}</h3>

                        <p>
                          Customer on Angan Properties since{' '}
                          {new Date(customerProfile.member_since).toLocaleDateString(
                            'en-IN',
                            { month: 'long', year: 'numeric' }
                          )}
                        </p>

                        <span className="details-customer-property-count">
                          <Home size={15} />
                          {customerProfile.total_properties} properties listed
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="details-customer-profile-button"
                      onClick={() => navigate(`/customers/${property.owner}`)}
                    >
                      View Customer Profile
                      <ArrowRight size={17} />
                    </button>
                  </div>

                  {customerProfile.properties?.filter(
                    item => item.id !== property.id
                  ).length > 0 && (
                      <div className="details-other-properties">
                        <div className="details-other-properties-heading">
                          <div>
                            <span className="details-eyebrow">MORE FROM THIS CUSTOMER</span>
                            <h3>Other Listed Properties</h3>
                          </div>
                        </div>

                        <div className="details-other-properties-grid">
                          {customerProfile.properties
                            .filter(item => item.id !== property.id)
                            .map(item => (
                              <article
                                key={item.id}
                                className="details-other-property-card"
                                onClick={() => navigate(`/properties/${item.id}`)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    navigate(`/properties/${item.id}`);
                                  }
                                }}
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    loading="lazy"
                                    decoding="async"
                                  />
                                ) : (
                                  <div className="details-other-property-placeholder">
                                    <Home size={30} />
                                  </div>
                                )}

                                <div className="details-other-property-content">
                                  <h4>{item.title}</h4>

                                  <p>
                                    <MapPin size={14} />
                                    {item.location}
                                  </p>

                                  <span>View Property <ArrowRight size={14} /></span>
                                </div>
                              </article>
                            ))}
                        </div>
                      </div>
                    )}
                </>
              ) : (
                <p className="details-profile-message">
                  Customer profile is currently unavailable.
                </p>
              )}
            </section>



            {/* PREMIUM PROPERTY REVIEWS AND RATINGS */}
            <section className="details-reviews-section">

              <div className="details-section-heading">
                <span className="details-eyebrow">CUSTOMER EXPERIENCES</span>
                <h2>Reviews & Ratings</h2>
                <p>Discover what customers say about this property.</p>
              </div>

              {/* RATING SUMMARY */}
              <div className="details-rating-summary">

                <div className="details-rating-overall">
                  <strong className="details-rating-number">
                    {Number(reviewSummary.average_rating || 0).toFixed(1)}
                  </strong>

                  <div className="details-rating-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={20}
                        fill={
                          star <= Math.round(reviewSummary.average_rating)
                            ? 'currentColor'
                            : 'none'
                        }
                      />
                    ))}
                  </div>

                  <span>
                    Based on {reviewSummary.total_reviews} reviews
                  </span>
                </div>

                <div className="details-rating-breakdown">
                  {ratingBreakdown.map((item) => (
                    <div className="details-rating-row" key={item.star}>
                      <span>{item.star} star</span>

                      <div className="details-rating-track">
                        <div
                          className="details-rating-fill"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>

                      <span className="details-rating-count">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>

              </div>

              {/* WRITE A REVIEW */}
              <div className="details-write-review">
                <h3>Share Your Experience</h3>
                <p>Your feedback helps other customers make informed decisions.</p>

                <form onSubmit={handleSubmitReview}>

                  <label className="details-review-label">
                    Your Rating
                  </label>

                  <div className="details-review-star-picker">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={reviewRating === star}
                      >
                        <Star
                          size={29}
                          fill={star <= reviewRating ? 'currentColor' : 'none'}
                        />
                      </button>
                    ))}
                  </div>

                  <label className="details-review-label" htmlFor="review-comment">
                    Your Experience
                  </label>

                  <textarea
                    id="review-comment"
                    className="details-review-textarea"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience with this property..."
                    rows={4}
                  />

                  {reviewError && (
                    <div className="details-review-error">
                      {reviewError}

                      {reviewError.includes('log in') && (
                        <button
                          type="button"
                          onClick={() => navigate('/login')}
                        >
                          Login
                        </button>
                      )}
                    </div>
                  )}

                  {reviewSuccess && (
                    <div className="details-review-success">
                      {reviewSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="details-review-submit"
                    disabled={reviewSubmitting}
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                    {!reviewSubmitting && <ArrowRight size={17} />}
                  </button>

                </form>
              </div>

              <div className="details-reviews-divider" />

              {/* ALL REVIEWS */}
              <div className="details-all-reviews">

                <div className="details-all-reviews-heading">
                  <h3>Customer Feedback</h3>
                  <span>{reviews.length} reviews</span>
                </div>

                {reviewActionError && editingReviewId === null && (
                  <div className="details-review-error">
                    {reviewActionError}
                  </div>
                )}

                {reviews.length === 0 ? (
                  <div className="details-no-reviews">
                    <Star size={30} />
                    <h4>No Reviews Yet</h4>
                    <p>Be the first to share your experience with this property.</p>
                  </div>
                ) : (
                  <div className="details-review-list">

                    {reviews.map((review) => {
                      const isOwnReview =
                        user?.id != null &&
                        Number(review.user_id) === Number(user.id);

                      const isEditing = editingReviewId === review.id;

                      return (
                        <article className="details-review-card" key={review.id}>

                          {/* REVIEW HEADER */}
                          <div className="details-review-header">

                            <div className="details-review-customer">
                              <div className="details-review-avatar">
                                {review.user?.charAt(0).toUpperCase() || 'C'}
                              </div>

                              <div>
                                <strong>{review.user}</strong>

                                <span className="details-review-date">
                                  {new Date(review.created_at).toLocaleDateString('en-IN')}
                                </span>
                              </div>
                            </div>

                            {review.verified && (
                              <span className="details-verified-badge">
                                <CheckCircle size={14} />
                                Verified Enquiry
                              </span>
                            )}

                          </div>

                          {/* REVIEW RATING */}
                          {!isEditing && (
                            <div className="details-review-stars">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  size={17}
                                  fill={star <= review.rating ? 'currentColor' : 'none'}
                                />
                              ))}
                            </div>
                          )}

                          {/* REVIEW COMMENT */}
                          {!isEditing && review.comment && (
                            <p className="details-review-comment">
                              {review.comment}
                            </p>
                          )}

                          {/* EDIT AND DELETE */}
                          {isOwnReview && !isEditing && (
                            <div className="details-review-actions">

                              <button
                                type="button"
                                onClick={() => handleEditReview(review)}
                                disabled={reviewActionLoading}
                                className="details-review-edit-button"
                              >
                                <Pencil size={15} />
                                Edit Review
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteReview(review.id)}
                                disabled={reviewActionLoading}
                                className="details-review-delete-button"
                              >
                                <Trash2 size={15} />
                                Delete
                              </button>

                            </div>
                          )}

                          {/* INLINE EDIT FORM */}
                          {isEditing && (
                            <div className="details-review-edit-form">

                              <h4>Edit Your Review</h4>

                              <label className="details-review-label">
                                Update Rating
                              </label>

                              <div className="details-review-star-picker">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setEditReviewRating(star)}
                                    aria-label={`Change rating to ${star} stars`}
                                  >
                                    <Star
                                      size={27}
                                      fill={star <= editReviewRating ? 'currentColor' : 'none'}
                                    />
                                  </button>
                                ))}
                              </div>

                              <label
                                className="details-review-label"
                                htmlFor={`edit-review-${review.id}`}
                              >
                                Update Comment
                              </label>

                              <textarea
                                id={`edit-review-${review.id}`}
                                className="details-review-textarea"
                                value={editReviewComment}
                                onChange={(e) => setEditReviewComment(e.target.value)}
                                placeholder="Update your experience..."
                                rows={4}
                              />

                              {reviewActionError && (
                                <div className="details-review-error">
                                  {reviewActionError}
                                </div>
                              )}

                              <div className="details-review-edit-actions">

                                <button
                                  type="button"
                                  onClick={() => handleUpdateReview(review.id)}
                                  disabled={reviewActionLoading}
                                  className="details-review-submit"
                                >
                                  <Save size={16} />
                                  {reviewActionLoading ? 'Saving...' : 'Save Changes'}
                                </button>

                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  disabled={reviewActionLoading}
                                  className="details-review-cancel"
                                >
                                  <X size={16} />
                                  Cancel
                                </button>

                              </div>

                            </div>
                          )}

                        </article>
                      );
                    })}

                  </div>
                )}

              </div>
            </section>

          </div>

          {/* PREMIUM PROPERTY LOCATION MAP */}
          <section className="details-location-section">
            <div className="details-section-heading">
              <span className="details-eyebrow">EXPLORE THE NEIGHBOURHOOD</span>
              <h2>Property Location</h2>
              <p className="details-location-address">
                <MapPin size={17} />
                {property.location}
              </p>
            </div>

            <div className="details-location-map-container">
              {property.latitude != null &&
                property.latitude !== '' &&
                property.longitude != null &&
                property.longitude !== '' ? (
                <PropertyMap properties={[property]} />
              ) : (
                <div className="details-map-unavailable">
                  <MapPin size={28} />
                  <p>Map location is not available for this property.</p>
                </div>
              )}
            </div>
          </section>

        </div>
      </div>
    </>
  );
}

export default PropertyDetails;
