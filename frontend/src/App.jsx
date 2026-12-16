
import React, { useEffect, useState, lazy, Suspense } from 'react';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import HomeHero from './components/HomeHero';
import HomeSections from './components/HomeSections';

// LAZY-LOADED PAGES AND COMPONENTS
const PropertyDetails = lazy(() => import('./pages/PropertyDetails'));
const PropertyEnquiry = lazy(() => import('./pages/PropertyEnquiry'));
const Login = lazy(() => import('./pages/Login'));
const AddProperty = lazy(() => import('./pages/AddProperty'));
const EditProperty = lazy(() => import('./pages/EditProperty'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const Register = lazy(() => import('./pages/Register'));
const CustomerProfile = lazy(() => import('./pages/CustomerProfile'));
const PropertyMap = lazy(() => import('./components/PropertyMap'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const AccountSettings = lazy(() => import('./pages/AccountSettings'));

import {
  Search,
  MapPin,
  BedDouble,
  Bath,
  ArrowRight,
  Heart,
  Building2,
  ShieldCheck,
  KeyRound,
  SlidersHorizontal,
  X
} from 'lucide-react';

import { HelmetProvider } from 'react-helmet-async';
import { Helmet } from 'react-helmet-async';

import './App.css';
import { getProperties } from './services/propertyService';
import api from './services/api';

function App() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  // PROPERTY COMPARISON
  const [compareIds, setCompareIds] = useState([]);
  const [showComparison, setShowComparison] = useState(false);

  // RECENTLY VIEWED PROPERTIES
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [authChecked, setAuthChecked] = useState(false);

  const [authCheckedPath, setAuthCheckedPath] = useState(null);

  const recentlyViewedKey = user?.id
    ? `angan_recently_viewed_${user.id}`
    : 'angan_recently_viewed_guest';

  const [searchLocation, setSearchLocation] = useState('');
  const [appliedLocation, setAppliedLocation] = useState('');
  const [selectedPropertyType, setSelectedPropertyType] = useState('all');

  // ADVANCED FILTER STATES
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [selectedBedrooms, setSelectedBedrooms] = useState('all');
  const [sortBy, setSortBy] = useState('default');

  const navigate = useNavigate();
  const location = useLocation();

  const [viewMode, setViewMode] = useState('list');

  const searchParams = new URLSearchParams(location.search);
  const listingType = searchParams.get('type') || 'sale';

  // BUDGET VALIDATION
  const budgetError =
    minBudget !== '' &&
      maxBudget !== '' &&
      Number(minBudget) > Number(maxBudget)
      ? 'Minimum budget cannot be greater than maximum budget.'
      : '';

  // FILTER PROPERTIES
  const filteredProperties = (budgetError ? [] : properties)
    .filter((property) => {
      const matchesType = property.listing_type === listingType;

      const matchesLocation =
        !appliedLocation ||
        String(property.location || '')
          .toLowerCase()
          .includes(appliedLocation.toLowerCase());

      const matchesCategory =
        selectedPropertyType === 'all' ||
        property.property_type === selectedPropertyType;

      const propertyPrice = Number(
        listingType === 'sale'
          ? property.sale_price
          : property.rent
      );

      const matchesMinBudget =
        minBudget === '' ||
        propertyPrice >= Number(minBudget);

      const matchesMaxBudget =
        maxBudget === '' ||
        propertyPrice <= Number(maxBudget);

      const matchesBedrooms =
        selectedPropertyType === 'plot' ||
        selectedBedrooms === 'all' ||
        (
          selectedBedrooms === '5+'
            ? Number(property.bedrooms) >= 5
            : Number(property.bedrooms) === Number(selectedBedrooms)
        );

      return (
        matchesType &&
        matchesLocation &&
        matchesCategory &&
        matchesMinBudget &&
        matchesMaxBudget &&
        matchesBedrooms
      );
    })
    .sort((a, b) => {
      const priceA = Number(
        listingType === 'sale' ? a.sale_price : a.rent
      ) || 0;

      const priceB = Number(
        listingType === 'sale' ? b.sale_price : b.rent
      ) || 0;

      if (sortBy === 'low-high') {
        return priceA - priceB;
      }

      if (sortBy === 'high-low') {
        return priceB - priceA;
      }

      return 0;
    });

  // CLEAR ALL FILTERS
  const clearFilters = () => {
    setSearchLocation('');
    setAppliedLocation('');
    setSelectedPropertyType('all');
    setMinBudget('');
    setMaxBudget('');
    setSelectedBedrooms('all');
    setSortBy('default');
  };

  // ADD OR REMOVE PROPERTY FROM COMPARISON
  const handleCompare = (propertyId) => {
    setCompareIds((prevIds) => {
      if (prevIds.includes(propertyId)) {
        return prevIds.filter((id) => id !== propertyId);
      }

      if (prevIds.length >= 3) {
        alert('You can compare a maximum of 3 properties.');
        return prevIds;
      }

      return [...prevIds, propertyId];
    });
  };

  // GET SELECTED PROPERTIES FOR COMPARISON
  const comparisonProperties = properties.filter((property) =>
    compareIds.includes(property.id)
  );

  // REFRESH CUSTOMER-SPECIFIC RECENTLY VIEWED PROPERTIES
  useEffect(() => {
    if (!authChecked) return;

    try {
      const history = JSON.parse(
        localStorage.getItem(recentlyViewedKey) || '[]'
      );

      setRecentlyViewed(history);
    } catch (err) {
      console.error('Unable to load recently viewed properties:', err);
      setRecentlyViewed([]);
    }
  }, [location.pathname, recentlyViewedKey, authChecked]);

  // REMOVE ONE RECENTLY VIEWED PROPERTY
  const removeRecentlyViewed = (propertyId) => {
    const updatedHistory = recentlyViewed.filter(
      (property) => property.id !== propertyId
    );

    localStorage.setItem(
      recentlyViewedKey,
      JSON.stringify(updatedHistory)
    );

    setRecentlyViewed(updatedHistory);
  };

  // CLEAR RECENTLY VIEWED HISTORY
  const clearRecentlyViewed = () => {
    localStorage.removeItem(recentlyViewedKey);
    setRecentlyViewed([]);
  };

  // ADD PROPERTY TO FAVOURITES
  const handleAddFavourite = async (propertyId) => {
    if (!user) {
      alert('Please login to add properties to favourites.');
      navigate('/login');
      return;
    }

    try {
      await api.post('bookings/favourites/', {
        property: propertyId
      });

      alert('Property added to favourites!');
    } catch (err) {
      console.error('Favourite error:', err);

      alert(
        err.response?.data?.error ||
        'Unable to add property to favourites.'
      );
    }
  };

  // FETCH CURRENT USER
  useEffect(() => {
    let isCurrent = true;
    const currentPath = location.pathname;

    const fetchCurrentUser = async () => {
      try {
        const response = await api.get('accounts/me/');

        if (isCurrent) {
          setUser(response.data);
        }
      } catch (err) {
        if (isCurrent) {
          setUser(null);
        }
      } finally {
        if (isCurrent) {
          setAuthChecked(true);
          setAuthCheckedPath(currentPath);
        }
      }
    };

    fetchCurrentUser();

    return () => {
      isCurrent = false;
    };
  }, [location.pathname]);

  // FETCH PROPERTIES
  useEffect(() => {
    const fetchProperties = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await getProperties();
        setProperties(data);
      } catch (err) {
        console.error('Error fetching properties:', err);
        setError('Unable to load properties. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  // HOMEPAGE
  const homePage = (
    <>
      <Helmet>
        <title>Angan Properties | Find Properties for Sale and Rent</title>

        <meta
          name="description"
          content="Discover homes, apartments, villas, plots and commercial properties for sale and rent with Angan Properties. Explore listings and connect directly with customers."
        />

        <meta
          name="keywords"
          content="Angan Properties, properties for sale, properties for rent, houses, apartments, villas, plots, real estate India"
        />

        <meta property="og:title" content="Angan Properties | Find Your Perfect Property" />

        <meta
          property="og:description"
          content="Explore properties for sale and rent. Find your next home with Angan Properties."
        />

        <meta property="og:type" content="website" />

        <meta property="og:site_name" content="Angan Properties" />

        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <div className="app">


        {/* PREMIUM EDITORIAL HERO */}
        <HomeHero
          listingType={listingType}
          onListingTypeChange={(type) => {
            clearFilters();
            navigate(`/?type=${type}`);
          }}
          searchLocation={searchLocation}
          setSearchLocation={setSearchLocation}
          onSearch={() => {
            setAppliedLocation(searchLocation.trim());

            document
              .getElementById('properties')
              ?.scrollIntoView({
                behavior: 'smooth'
              });
          }}
          selectedPropertyType={selectedPropertyType}
          setSelectedPropertyType={setSelectedPropertyType}
          minBudget={minBudget}
          setMinBudget={setMinBudget}
          maxBudget={maxBudget}
          setMaxBudget={setMaxBudget}
          selectedBedrooms={selectedBedrooms}
          setSelectedBedrooms={setSelectedBedrooms}
        />


        {/* RECENTLY VIEWED PROPERTIES */}
        {authChecked && recentlyViewed.length > 0 && (
          <section
            className="properties-section"
            style={{ background: '#f8fafc' }}
          >
            <div className="container">
              <div className="section-heading">
                <div>
                  <span className="section-tag">
                    YOUR BROWSING HISTORY
                  </span>

                  <h2>Recently Viewed Properties</h2>

                  <p>
                    Continue exploring properties you viewed earlier.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearRecentlyViewed}
                  style={{
                    border: '1px solid #fecaca',
                    background: '#ffffff',
                    color: '#dc2626',
                    padding: '10px 15px',
                    borderRadius: '7px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Clear History
                </button>
              </div>

              <div className="property-grid">
                {recentlyViewed.map((property) => (
                  <div
                    className="property-card"
                    key={property.id}
                  >
                    <div className="property-image">
                      <img
                        src={
                          property.image ||
                          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'
                        }
                        alt={property.title}
                      />

                      <button
                        type="button"
                        onClick={() => removeRecentlyViewed(property.id)}
                        aria-label="Remove from recently viewed"
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          border: 'none',
                          background: '#ffffff',
                          color: '#dc2626',
                          borderRadius: '50%',
                          width: '34px',
                          height: '34px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <X size={18} />
                      </button>

                      <span className="listing-badge">
                        {property.listing_type === 'sale'
                          ? 'For Sale'
                          : 'For Rent'}
                      </span>
                    </div>

                    <div className="property-info">
                      <span className="property-type-badge">
                        {property.property_type?.toUpperCase()}
                      </span>

                      <h3>{property.title}</h3>

                      <p className="property-location">
                        <MapPin size={16} />
                        {property.location}
                      </p>

                      {property.area_sqft && (
                        <p className="property-area">
                          {Number(property.area_sqft).toLocaleString('en-IN')} sq.ft.
                        </p>
                      )}

                      <div className="property-bottom">
                        <div className="property-price">
                          <strong>
                            ₹{Number(
                              property.listing_type === 'sale'
                                ? property.sale_price
                                : property.rent
                            ).toLocaleString('en-IN')}
                          </strong>

                          <small>
                            {property.listing_type === 'rent'
                              ? '/ month'
                              : 'Sale Price'}
                          </small>
                        </div>

                        <button
                          className="details-btn"
                          onClick={() =>
                            navigate(`/properties/${property.id}`)
                          }
                        >
                          View Again <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* PROPERTY COMPARISON PANEL */}
        {compareIds.length > 0 && (
          <section style={{
            background: '#f1f5f9',
            padding: '18px 0',
            borderBottom: '1px solid #e2e8f0'
          }}>
            <div className="container" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '15px'
            }}>
              <div>
                <h3 style={{
                  margin: '0 0 5px',
                  color: '#1e293b'
                }}>
                  Compare Properties ({compareIds.length}/3)
                </h3>

                <p style={{
                  margin: 0,
                  color: '#64748b',
                  fontSize: '13px'
                }}>
                  Select up to 3 properties to compare their features.
                </p>
              </div>

              <div style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  disabled={compareIds.length < 2}
                  onClick={() => setShowComparison(true)}
                  style={{
                    padding: '11px 20px',
                    background: compareIds.length >= 2
                      ? '#315f9f'
                      : '#94a3b8',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '7px',
                    fontWeight: '600',
                    cursor: compareIds.length >= 2
                      ? 'pointer'
                      : 'not-allowed'
                  }}
                >
                  Compare Now
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCompareIds([]);
                    setShowComparison(false);
                  }}
                  style={{
                    padding: '11px 16px',
                    background: '#ffffff',
                    color: '#dc2626',
                    border: '1px solid #fecaca',
                    borderRadius: '7px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          </section>
        )}

        {/* PROPERTIES SECTION */}
        <section
          className="properties-section"
          id="properties"
        >
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-tag">
                  EXPLORE PROPERTIES
                </span>

                <h2>
                  {listingType === 'sale'
                    ? 'Properties for Sale'
                    : 'Properties for Rent'}
                </h2>

                <p>
                  Discover properties that match your lifestyle
                  and budget.
                </p>
              </div>

              <button
                className="view-all"
                onClick={clearFilters}
              >
                View All <ArrowRight size={18} />
              </button>
            </div>

            {/* PROPERTY CATEGORIES */}
            <div className="property-categories">
              {[
                { value: 'all', label: 'All Properties' },
                { value: 'apartment', label: 'Flats' },
                { value: 'house', label: 'Houses' },
                { value: 'villa', label: 'Villas' },
                { value: 'pg', label: 'PG' },
                { value: 'plot', label: 'Plots' },
                { value: 'room', label: 'Rooms' },
                { value: 'commercial', label: 'Commercial' }
              ].map((category) => (
                <button
                  key={category.value}
                  className={
                    selectedPropertyType === category.value
                      ? 'active'
                      : ''
                  }
                  onClick={() => {
                    setSelectedPropertyType(category.value);
                    setSelectedBedrooms('all');
                  }}
                >
                  {category.label}
                </button>
              ))}
            </div>

            {/* ADVANCED FILTERS */}
            <div style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '25px'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '18px'
              }}>
                <h3 style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  margin: 0,
                  color: '#1e293b',
                  fontSize: '17px'
                }}>
                  <SlidersHorizontal size={19} />
                  Advanced Filters
                </h3>

                <button
                  type="button"
                  onClick={clearFilters}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    border: 'none',
                    background: 'transparent',
                    color: '#315f9f',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  <X size={16} />
                  Clear Filters
                </button>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '15px'
              }}>
                <div>
                  <label style={filterLabelStyle}>
                    Minimum Budget (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    placeholder="Minimum price"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    style={filterInputStyle}
                  />
                </div>

                <div>
                  <label style={filterLabelStyle}>
                    Maximum Budget (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    placeholder="Maximum price"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    style={filterInputStyle}
                  />
                </div>

                {selectedPropertyType !== 'plot' && (
                  <div>
                    <label style={filterLabelStyle}>
                      Bedrooms
                    </label>

                    <select
                      value={selectedBedrooms}
                      onChange={(e) => setSelectedBedrooms(e.target.value)}
                      style={filterInputStyle}
                    >
                      <option value="all">Any Bedrooms</option>
                      <option value="1">1 Bedroom</option>
                      <option value="2">2 Bedrooms</option>
                      <option value="3">3 Bedrooms</option>
                      <option value="4">4 Bedrooms</option>
                      <option value="5+">5+ Bedrooms</option>
                    </select>
                  </div>
                )}

                <div>
                  <label style={filterLabelStyle}>
                    Sort By
                  </label>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={filterInputStyle}
                  >
                    <option value="default">Default Order</option>
                    <option value="low-high">Price: Low to High</option>
                    <option value="high-low">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {budgetError ? (
                <p style={{
                  color: '#dc2626',
                  fontSize: '13px',
                  fontWeight: '600',
                  marginTop: '15px',
                  marginBottom: 0
                }}>
                  {budgetError}
                </p>
              ) : (
                <p style={{
                  color: '#64748b',
                  fontSize: '13px',
                  marginTop: '15px',
                  marginBottom: 0
                }}>
                  Showing {filteredProperties.length} matching properties
                </p>
              )}
            </div>
            {/* PROPERTY CARDS */}

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '20px',
              flexWrap: 'wrap'
            }}>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                style={{
                  padding: '10px 18px',
                  border: '1px solid #315f9f',
                  borderRadius: '7px',
                  background: viewMode === 'list' ? '#315f9f' : '#ffffff',
                  color: viewMode === 'list' ? '#ffffff' : '#315f9f',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                List View
              </button>

              <button
                type="button"
                onClick={() => setViewMode('map')}
                aria-pressed={viewMode === 'map'}
                style={{
                  padding: '10px 18px',
                  border: '1px solid #315f9f',
                  borderRadius: '7px',
                  background: viewMode === 'map' ? '#315f9f' : '#ffffff',
                  color: viewMode === 'map' ? '#ffffff' : '#315f9f',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                <MapPin size={15} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
                Map View
              </button>
            </div>

            {loading && <p>Loading properties...</p>}

            {error && <p>{error}</p>}

            {!loading &&
              !error &&
              filteredProperties.length === 0 && (
                <p>
                  No properties found. Try changing your search or filters.
                </p>
              )}

            {!loading &&
              !error &&
              filteredProperties.length > 0 &&
              viewMode === 'map' && (
                <PropertyMap properties={filteredProperties} />
              )}

            {!loading &&
              !error &&
              viewMode === 'list' && (
                <div className="property-grid">
                  {filteredProperties.map((property) => (
                    <div
                      className="property-card"
                      key={property.id}
                    >
                      <div className="property-image">
                        <img
                          src={
                            property.images?.[0]?.image ||
                            'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'
                          }
                          alt={property.title}
                        />

                        <button
                          className="favorite-btn"
                          aria-label="Add to favourites"
                          onClick={() => handleAddFavourite(property.id)}
                        >
                          <Heart size={20} />
                        </button>

                        <span className="available-badge">
                          {property.is_available ? 'Available' : 'Not Available'}
                        </span>

                        <span className="listing-badge">
                          {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
                        </span>
                      </div>

                      <div className="property-info">
                        <span className="property-type-badge">
                          {property.property_type?.toUpperCase()}
                        </span>

                        <h3>{property.title}</h3>

                        <p className="property-location">
                          <MapPin size={16} />
                          {property.location}
                        </p>

                        {property.area_sqft && (
                          <p className="property-area">
                            {Number(property.area_sqft).toLocaleString('en-IN')} sq.ft.
                          </p>
                        )}

                        {property.property_type !== 'plot' && (
                          <div className="property-features">
                            <span>
                              <BedDouble size={17} />
                              {property.bedrooms} Bedrooms
                            </span>

                            <span>
                              <Bath size={17} />
                              {property.bathrooms} Bathrooms
                            </span>
                          </div>
                        )}

                        <div className="property-bottom">
                          <div className="property-price">
                            {property.listing_type === 'sale' ? (
                              <>
                                <strong>
                                  ₹{Number(property.sale_price).toLocaleString('en-IN')}
                                </strong>
                                <small>Sale Price</small>
                              </>
                            ) : (
                              <>
                                <strong>
                                  ₹{Number(property.rent).toLocaleString('en-IN')}
                                </strong>
                                <small>/ month</small>
                              </>
                            )}
                          </div>

                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap'
                          }}>
                            <button
                              type="button"
                              onClick={() => handleCompare(property.id)}
                              style={{
                                padding: '9px 12px',
                                border: '1px solid #315f9f',
                                borderRadius: '7px',
                                background: compareIds.includes(property.id)
                                  ? '#315f9f'
                                  : '#ffffff',
                                color: compareIds.includes(property.id)
                                  ? '#ffffff'
                                  : '#315f9f',
                                fontWeight: '600',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              {compareIds.includes(property.id) ? 'Remove' : 'Compare'}
                            </button>

                            <button
                              className="details-btn"
                              onClick={() => navigate(`/properties/${property.id}`)}
                            >
                              Details <ArrowRight size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </section>

        {/* PROPERTY COMPARISON TABLE */}
        {showComparison && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '15px'
          }}>
            <div style={{
              background: '#ffffff',
              width: '100%',
              maxWidth: '1100px',
              maxHeight: '90vh',
              overflow: 'auto',
              borderRadius: '14px',
              padding: '22px'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '20px'
              }}>
                <div>
                  <h2 style={{
                    margin: 0,
                    color: '#1e293b'
                  }}>
                    Compare Properties
                  </h2>

                  <p style={{
                    color: '#64748b',
                    margin: '5px 0 0',
                    fontSize: '13px'
                  }}>
                    Compare property features side by side.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowComparison(false)}
                  style={{
                    border: 'none',
                    background: '#f1f5f9',
                    borderRadius: '7px',
                    padding: '9px 13px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Close
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  minWidth: '650px',
                  borderCollapse: 'collapse',
                  textAlign: 'left'
                }}>
                  <thead>
                    <tr>
                      <th style={comparisonCellStyle}>
                        Property Details
                      </th>

                      {comparisonProperties.map((property) => (
                        <th
                          key={property.id}
                          style={comparisonCellStyle}
                        >
                          <div>{property.title}</div>

                          <button
                            type="button"
                            onClick={() => {
                              handleCompare(property.id);

                              if (comparisonProperties.length <= 2) {
                                setShowComparison(false);
                              }
                            }}
                            style={{
                              marginTop: '8px',
                              border: 'none',
                              background: '#fee2e2',
                              color: '#b91c1c',
                              padding: '6px 9px',
                              borderRadius: '5px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            Remove
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {[
                      {
                        label: 'Listing Type',
                        value: (p) =>
                          p.listing_type === 'sale' ? 'For Sale' : 'For Rent'
                      },
                      {
                        label: 'Property Type',
                        value: (p) => p.property_type || 'N/A'
                      },
                      {
                        label: 'Location',
                        value: (p) => p.location || 'N/A'
                      },
                      {
                        label: 'Price',
                        value: (p) => {
                          const price = p.listing_type === 'sale'
                            ? p.sale_price
                            : p.rent;

                          return price
                            ? `₹${Number(price).toLocaleString('en-IN')}${p.listing_type === 'rent' ? ' / month' : ''}`
                            : 'N/A';
                        }
                      },
                      {
                        label: 'Area',
                        value: (p) => p.area_sqft
                          ? `${Number(p.area_sqft).toLocaleString('en-IN')} sq.ft.`
                          : 'N/A'
                      },
                      {
                        label: 'Bedrooms',
                        value: (p) => p.property_type === 'plot'
                          ? 'Not applicable'
                          : p.bedrooms ?? 'N/A'
                      },
                      {
                        label: 'Bathrooms',
                        value: (p) => p.property_type === 'plot'
                          ? 'Not applicable'
                          : p.bathrooms ?? 'N/A'
                      },
                      {
                        label: 'Availability',
                        value: (p) => p.is_available ? 'Available' : 'Not Available'
                      }
                    ].map((item) => (
                      <tr key={item.label}>
                        <td style={{
                          ...comparisonCellStyle,
                          fontWeight: '600',
                          background: '#f8fafc'
                        }}>
                          {item.label}
                        </td>

                        {comparisonProperties.map((property) => (
                          <td
                            key={property.id}
                            style={comparisonCellStyle}
                          >
                            {item.value(property)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '20px',
                gap: '10px'
              }}>
                <button
                  type="button"
                  onClick={() => setShowComparison(false)}
                  style={{
                    padding: '11px 18px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '7px',
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  Close Comparison
                </button>
              </div>
            </div>
          </div>
        )}


        {/* PREMIUM HOMEPAGE EDITORIAL SECTIONS */}
        <HomeSections
          onSelectLocation={(city) => {
            setSearchLocation(city);
            setAppliedLocation(city);

            document
              .getElementById('properties')
              ?.scrollIntoView({
                behavior: 'smooth'
              });
          }}
          onListProperty={() => {
            if (!user) {
              navigate('/login');
              return;
            }

            navigate('/add-property');
          }}
        />


        {/* FOOTER */}
        <footer className="luxury-footer" id="contact">
          <div className="container">

            <div className="footer-main">

              {/* BRAND */}
              <div className="footer-brand">
                <a
                  href="/"
                  className="footer-logo"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  angan<span>.</span>
                </a>

                <p className="footer-tagline">
                  Find your space. Build your future.
                </p>

                <p className="footer-description">
                  Discover meaningful spaces, explore exceptional
                  properties, and connect with people to find a place
                  that feels like home.
                </p>
              </div>

              {/* EXPLORE */}
              <div className="footer-column">
                <h3>Explore</h3>

                <a href="#properties">Properties</a>
                <a href="#about">About Angan</a>
                <a href="#popular-locations">Popular Locations</a>
              </div>

              {/* PROPERTIES */}
              <div className="footer-column">
                <h3>Properties</h3>

                <button onClick={() => navigate('/?type=sale')}>
                  Buy Property
                </button>

                <button onClick={() => navigate('/?type=rent')}>
                  Rent Property
                </button>

                <button
                  onClick={() => navigate(user ? '/add-property' : '/login')}
                >
                  List Your Property
                </button>
              </div>

              {/* ACCOUNT */}
              <div className="footer-column">
                <h3>Your Account</h3>

                <button onClick={() => navigate('/login')}>
                  Sign In
                </button>

                <button onClick={() => navigate('/register')}>
                  Create Account
                </button>

                <button onClick={() => navigate('/customer-dashboard')}>
                  Customer Dashboard
                </button>
              </div>

            </div>

            <div className="footer-divider"></div>

            {/* FOOTER BOTTOM */}
            <div className="footer-bottom">
              <p>
                © {new Date().getFullYear()} Angan Properties.
                All rights reserved.
              </p>

              <p className="footer-bottom-tagline">
                A place to belong.
              </p>
            </div>

          </div>
        </footer>

      </div>
    </>
  );

  return (
    <HelmetProvider>
      <>
        <Navbar
          user={user}
          setUser={setUser}
        />

        <Suspense
          fallback={
            <div style={{
              padding: '50px',
              textAlign: 'center',
              fontSize: '16px'
            }}>
              Loading page...
            </div>
          }
        >
          <Routes>
            <Route
              path="/"
              element={homePage}
            />

            <Route
              path="/properties/:id"
              element={<PropertyDetails user={user} />}
            />

            <Route
              path="/properties/:id/enquire"
              element={<PropertyEnquiry user={user} />}
            />

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/forgot-password"
              element={<ForgotPassword />}
            />

            <Route
              path="/reset-password/:uid/:token"
              element={<ResetPassword />}
            />

            {/* MAIN CUSTOMER DASHBOARD - LOGIN PROTECTED */}
            <Route
              path="/customer-dashboard/*"
              element={
                authCheckedPath !== location.pathname ? (
                  <div style={{ padding: '50px', textAlign: 'center' }}>
                    Checking your login...
                  </div>
                ) : user ? (
                  <CustomerDashboard
                    user={user}
                    recentlyViewed={recentlyViewed}
                    onRemoveRecentlyViewed={removeRecentlyViewed}
                    onClearRecentlyViewed={clearRecentlyViewed}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            {/* LEGACY DASHBOARD URLS */}
            <Route
              path="/owner-dashboard"
              element={<Navigate to="/customer-dashboard" replace />}
            />

            <Route
              path="/tenant-dashboard"
              element={<Navigate to="/customer-dashboard" replace />}
            />

            <Route
              path="/owner-rental-requests"
              element={<Navigate to="/customer-dashboard" replace />}
            />

            <Route
              path="/add-property"
              element={<AddProperty />}
            />

            <Route
              path="/edit-property/:id"
              element={<EditProperty />}
            />

            <Route
              path="/register"
              element={<Register />}
            />

            {/* PUBLIC CUSTOMER PROFILE - LEGACY URL RETAINED */}
            <Route
              path="/customers/:userId"
              element={<CustomerProfile />}
            />


            <Route
              path="/account-settings"
              element={
                user ? (
                  <AccountSettings />
                ) : (
                  <Navigate to="/login" />
                )
              }
            />

          </Routes>
        </Suspense>
      </>
    </HelmetProvider>
  );
}

const comparisonCellStyle = {
  padding: '13px',
  border: '1px solid #e2e8f0',
  color: '#334155',
  fontSize: '13px',
  verticalAlign: 'top',
  minWidth: '140px'
};

const filterLabelStyle = {
  display: 'block',
  marginBottom: '7px',
  fontSize: '13px',
  fontWeight: '600',
  color: '#334155'
};

const filterInputStyle = {
  width: '100%',
  height: '43px',
  padding: '0 11px',
  border: '1px solid #cbd5e1',
  borderRadius: '7px',
  background: '#ffffff',
  color: '#334155',
  fontSize: '14px',
  boxSizing: 'border-box',
  outline: 'none'
};

export default App;
