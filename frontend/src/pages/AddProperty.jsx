
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  MapPin,
  IndianRupee,
  ImagePlus,
  Save,
  Home,
  X,
} from 'lucide-react';

import api from '../services/api';
import LocationPicker from '../components/LocationPicker';
import './AddProperty.css';

function AddProperty() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    listing_type: 'rent',
    rent: '',
    sale_price: '',
    property_type: 'apartment',
    bedrooms: '',
    bathrooms: '',
    area_sqft: '',
    latitude: '',
    longitude: '',
  });

  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      images.forEach((image) => {
        URL.revokeObjectURL(image.preview);
      });
    };
  }, [images]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,

      ...(name === 'property_type' && value === 'plot'
        ? {
            bedrooms: 1,
            bathrooms: 1,
          }
        : {}),
    }));
  };

  const handleLocationSelect = ({
    latitude,
    longitude,
    address,
  }) => {
    setFormData((previousData) => ({
      ...previousData,
      latitude: latitude.toFixed(6),
      longitude: longitude.toFixed(6),
      ...(address ? { location: address } : {}),
    }));
  };

  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    const validFiles = selectedFiles.filter((file) =>
      file.type.startsWith('image/')
    );

    if (validFiles.length !== selectedFiles.length) {
      setError('Please select only image files.');
    } else {
      setError('');
    }

    const newImages = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      id: `${file.name}-${file.lastModified}-${Math.random()}`,
    }));

    setImages((previousImages) => [
      ...previousImages,
      ...newImages,
    ]);

    e.target.value = '';
  };

  const removeImage = (imageId) => {
    setImages((previousImages) => {
      const imageToRemove = previousImages.find(
        (image) => image.id === imageId
      );

      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
      }

      return previousImages.filter(
        (image) => image.id !== imageId
      );
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError('');

      const propertyData = { ...formData };

      if (propertyData.property_type === 'plot') {
        propertyData.bedrooms = 1;
        propertyData.bathrooms = 1;
      }

      const response = await api.post(
        'properties/',
        propertyData
      );

      if (images.length > 0) {
        const imageData = new FormData();

        images.forEach((image) => {
          imageData.append('images', image.file);
        });

        await api.post(
          `properties/${response.data.id}/images/`,
          imageData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );
      }

      alert('Property added successfully!');
      navigate('/customer-dashboard');

    } catch (err) {
      console.error('Add property error:', err);

      setError(
        err.response?.data
          ? JSON.stringify(err.response.data)
          : 'Unable to add property.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="add-property-page">
      <div className="add-property-container">

        <button
          type="button"
          className="add-property-back"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={17} />
          Back
        </button>

        {/* PAGE HEADER */}
        <header className="add-property-header">
          <span className="add-property-eyebrow">
            SHARE YOUR PROPERTY
          </span>

          <h1>List Your Property</h1>

          <p>
            Add your property details and connect with customers
            looking for their next place.
          </p>
        </header>

        <form
          className="add-property-card"
          onSubmit={handleSubmit}
        >

          {/* BASIC INFORMATION */}
          <section className="add-property-section">
            <div className="add-property-section-heading">
              <h2>01. Property Information</h2>
              <p>Start with the basic details of your property.</p>
            </div>

            <div className="add-property-grid">
              <div className="add-property-field add-property-field-full">
                <label htmlFor="property-title">
                  Property Title
                </label>

                <input
                  id="property-title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Spacious 3 BHK Apartment"
                  required
                />
              </div>

              <div className="add-property-field add-property-field-full">
                <label htmlFor="property-description">
                  Property Description
                </label>

                <textarea
                  id="property-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your property, its features and surroundings..."
                  required
                />
              </div>

              <div className="add-property-field">
                <label htmlFor="listing-type">
                  Listing Purpose
                </label>

                <select
                  id="listing-type"
                  name="listing_type"
                  value={formData.listing_type}
                  onChange={handleChange}
                >
                  <option value="rent">For Rent</option>
                  <option value="sale">For Sale</option>
                </select>
              </div>

              <div className="add-property-field">
                <label htmlFor="property-type">
                  Property Type
                </label>

                <select
                  id="property-type"
                  name="property_type"
                  value={formData.property_type}
                  onChange={handleChange}
                >
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                  <option value="villa">Villa</option>
                  <option value="pg">PG</option>
                  <option value="room">Room</option>
                  <option value="plot">Plot</option>
                  <option value="commercial">Commercial</option>
                </select>
              </div>

              <div className="add-property-field add-property-field-full">
                <label htmlFor="property-price">
                  {formData.listing_type === 'rent'
                    ? 'Monthly Rent (₹)'
                    : 'Sale Price (₹)'}
                </label>

                <input
                  id="property-price"
                  type="number"
                  min="1"
                  name={
                    formData.listing_type === 'rent'
                      ? 'rent'
                      : 'sale_price'
                  }
                  value={
                    formData.listing_type === 'rent'
                      ? formData.rent
                      : formData.sale_price
                  }
                  onChange={handleChange}
                  placeholder="Enter amount in rupees"
                  required
                />
              </div>
            </div>
          </section>

          {/* PROPERTY SPECIFICATIONS */}
          <section className="add-property-section">
            <div className="add-property-section-heading">
              <h2>02. Property Specifications</h2>
              <p>Provide the size and layout details.</p>
            </div>

            <div className="add-property-grid">
              {formData.property_type !== 'plot' && (
                <>
                  <div className="add-property-field">
                    <label htmlFor="property-bedrooms">
                      Bedrooms
                    </label>

                    <input
                      id="property-bedrooms"
                      type="number"
                      min="0"
                      name="bedrooms"
                      value={formData.bedrooms}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="add-property-field">
                    <label htmlFor="property-bathrooms">
                      Bathrooms
                    </label>

                    <input
                      id="property-bathrooms"
                      type="number"
                      min="0"
                      name="bathrooms"
                      value={formData.bathrooms}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </>
              )}

              <div className="add-property-field add-property-field-full">
                <label htmlFor="property-area">
                  Area (sq. ft.)
                </label>

                <input
                  id="property-area"
                  type="number"
                  min="1"
                  name="area_sqft"
                  value={formData.area_sqft}
                  onChange={handleChange}
                  placeholder="Enter area in square feet"
                  required
                />
              </div>
            </div>
          </section>

          {/* LOCATION */}
          <section className="add-property-section">
            <div className="add-property-section-heading">
              <h2>03. Property Location</h2>
              <p>
                Enter the address and select the property's
                position on the map.
              </p>
            </div>

            <div className="add-property-field">
              <label htmlFor="property-location">
                Property Address
              </label>

              <input
                id="property-location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Enter locality, city or full address"
                required
              />
            </div>

            <div className="add-property-location">
              <div className="add-property-field">
                <label>
                  Select Property Location on Map
                </label>

                <LocationPicker
                  latitude={formData.latitude}
                  longitude={formData.longitude}
                  onLocationSelect={handleLocationSelect}
                />

                <small>
                  Select the property location on the map
                  to save its coordinates.
                </small>
              </div>
            </div>
          </section>

          {/* IMAGES */}
          <section className="add-property-section">
            <div className="add-property-section-heading">
              <h2>04. Property Photographs</h2>
              <p>
                Add photographs to help customers explore
                your property.
              </p>
            </div>

            <label
              className="add-property-upload"
              htmlFor="property-images"
            >
              <input
                id="property-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
              />

              <p>
                Select multiple property photographs.
              </p>
            </label>

            {images.length > 0 && (
              <>
                <div className="add-property-image-grid">
                  {images.map((image, index) => (
                    <div
                      key={image.id}
                      className="add-property-image-card"
                    >
                      <img
                        src={image.preview}
                        alt={`Property preview ${index + 1}`}
                        loading="lazy"
                        decoding="async"
                      />

                      <button
                        type="button"
                        className="add-property-image-remove"
                        onClick={() => removeImage(image.id)}
                        disabled={loading}
                      >
                        <X size={14} />
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <p className="add-property-image-count">
                  {images.length} image(s) selected
                </p>
              </>
            )}
          </section>

          {/* SUBMIT */}
          {error && (
            <div className="add-property-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="add-property-submit"
            disabled={loading}
          >
            <Save size={18} />
            {loading ? 'Adding Property...' : 'Publish Property'}
          </button>

        </form>
      </div>
    </main>
  );
}

export default AddProperty;
