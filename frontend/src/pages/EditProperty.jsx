
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import LocationPicker from '../components/LocationPicker';
import {
    ArrowLeft,
    Save,
    Trash2,
    Upload,
    MapPin,
    LoaderCircle,
} from 'lucide-react';

import './EditProperty.css';

function EditProperty() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        location: '',
        latitude: '',
        longitude: '',
        listing_type: 'rent',
        rent: '',
        sale_price: '',
        property_type: 'apartment',
        bedrooms: '',
        bathrooms: '',
        area_sqft: '',
        is_available: true,
    });

    const [existingImages, setExistingImages] = useState([]);
    const [newImages, setNewImages] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProperty = async () => {
            try {
                const response = await api.get(`properties/${id}/`);

                const property = response.data;

                setFormData({
                    title: property.title || '',
                    description: property.description || '',
                    location: property.location || '',
                    latitude: property.latitude ?? '',
                    longitude: property.longitude ?? '',
                    listing_type: property.listing_type || 'rent',
                    rent: property.rent || '',
                    sale_price: property.sale_price || '',
                    property_type: property.property_type || 'apartment',
                    bedrooms: property.bedrooms ?? '',
                    bathrooms: property.bathrooms ?? '',
                    area_sqft: property.area_sqft ?? '',
                    is_available: property.is_available,
                });

                setExistingImages(property.images || []);

            } catch (err) {
                console.error(err);
                setError('Unable to load property details.');
            } finally {
                setLoading(false);
            }
        };

        fetchProperty();
    }, [id]);

    // Clean up preview URLs when the page is closed.
    useEffect(() => {
        return () => {
            newImages.forEach((image) => {
                URL.revokeObjectURL(image.preview);
            });
        };
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: type === 'checkbox' ? checked : value,

            ...(name === 'property_type' && value === 'plot'
                ? {
                    bedrooms: 1,
                    bathrooms: 1,
                }
                : {}),
        }));
    };

    // Update location using GPS or manual map selection.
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

    // Select additional images.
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

        const selectedImages = validFiles.map((file) => ({
            file,
            preview: URL.createObjectURL(file),
            id: `${file.name}-${file.lastModified}-${Math.random()}`,
        }));

        setNewImages((previousImages) => [
            ...previousImages,
            ...selectedImages,
        ]);

        e.target.value = '';
    };

    // Remove a newly selected image.
    const removeNewImage = (imageId) => {
        setNewImages((previousImages) => {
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

    // Delete an already uploaded image.
    const deleteExistingImage = async (imageId) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this property image?'
        );

        if (!confirmed) return;

        try {
            setError('');

            await api.delete(
                `properties/images/${imageId}/delete/`
            );

            setExistingImages((previousImages) =>
                previousImages.filter(
                    (image) => image.id !== imageId
                )
            );

        } catch (err) {
            console.error('Image delete error:', err);

            setError(
                err.response?.data
                    ? JSON.stringify(err.response.data)
                    : 'Unable to delete image.'
            );
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError('');

            const propertyData = { ...formData };

            if (propertyData.property_type === 'plot') {
                propertyData.bedrooms = 1;
                propertyData.bathrooms = 1;
            }

            // First update property details.
            await api.patch(
                `properties/${id}/`,
                propertyData
            );

            // Then upload any newly selected images.
            if (newImages.length > 0) {
                const imageData = new FormData();

                newImages.forEach((image) => {
                    imageData.append('images', image.file);
                });

                await api.post(
                    `properties/${id}/images/`,
                    imageData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                    }
                );
            }

            alert('Property updated successfully!');
            navigate('/customer-dashboard');

        } catch (err) {
            console.error('Update property error:', err);

            setError(
                err.response?.data
                    ? JSON.stringify(err.response.data)
                    : 'Unable to update property.'
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="edit-property-loading">
                <LoaderCircle size={25} />
                <span>Loading property details...</span>
            </div>
        );
    }

    return (
        <div className="edit-property-page">
            <div className="edit-property-container">

                <button
                    type="button"
                    className="edit-property-back"
                    onClick={() => navigate('/customer-dashboard')}
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </button>

                <div className="edit-property-header">
                    <span className="edit-property-eyebrow">
                        YOUR PROPERTY
                    </span>
                    <h1>Edit Property</h1>
                    <p>
                        Update your property information, location,
                        pricing and photographs.
                    </p>
                </div>

                <form
                    className="edit-property-card"
                    onSubmit={handleSubmit}
                >

                    {/* PROPERTY INFORMATION */}
                    <section className="edit-property-section">
                        <div className="edit-property-section-heading">
                            <h2>Property Information</h2>
                            <p>Update the basic details of your property.</p>
                        </div>

                        <div className="edit-property-grid">
                            <div className="edit-property-field edit-property-field-full">
                                <label>Property Title</label>
                                <input
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Enter property title"
                                    required
                                />
                            </div>

                            <div className="edit-property-field edit-property-field-full">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe your property..."
                                    required
                                />
                            </div>

                            <div className="edit-property-field edit-property-field-full">
                                <label>Location</label>
                                <input
                                    name="location"
                                    value={formData.location}
                                    onChange={handleChange}
                                    placeholder="Enter property location"
                                    required
                                />
                            </div>
                        </div>
                    </section>

                    {/* PROPERTY SPECIFICATIONS */}
                    <section className="edit-property-section">
                        <div className="edit-property-section-heading">
                            <h2>Property Specifications</h2>
                            <p>Update the type, purpose and pricing.</p>
                        </div>

                        <div className="edit-property-grid">
                            <div className="edit-property-field">
                                <label>Listing Purpose</label>
                                <select
                                    name="listing_type"
                                    value={formData.listing_type}
                                    onChange={handleChange}
                                >
                                    <option value="rent">For Rent</option>
                                    <option value="sale">For Sale</option>
                                </select>
                            </div>

                            <div className="edit-property-field">
                                <label>Property Type</label>
                                <select
                                    name="property_type"
                                    value={formData.property_type}
                                    onChange={handleChange}
                                >
                                    <option value="apartment">Apartment</option>
                                    <option value="house">House</option>
                                    <option value="room">Room</option>
                                    <option value="villa">Villa</option>
                                    <option value="pg">PG</option>
                                    <option value="plot">Plot</option>
                                    <option value="commercial">Commercial</option>
                                </select>
                            </div>

                            {formData.listing_type === 'rent' ? (
                                <div className="edit-property-field">
                                    <label>Monthly Rent (₹)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        name="rent"
                                        value={formData.rent}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            ) : (
                                <div className="edit-property-field">
                                    <label>Sale Price (₹)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        name="sale_price"
                                        value={formData.sale_price}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            )}

                            {formData.property_type !== 'plot' && (
                                <>
                                    <div className="edit-property-field">
                                        <label>Bedrooms</label>
                                        <input
                                            type="number"
                                            min="0"
                                            name="bedrooms"
                                            value={formData.bedrooms}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="edit-property-field">
                                        <label>Bathrooms</label>
                                        <input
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

                            <div className="edit-property-field">
                                <label>Area (sq. ft.)</label>
                                <input
                                    type="number"
                                    min="1"
                                    name="area_sqft"
                                    value={formData.area_sqft}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="edit-property-availability" style={{ marginTop: '22px' }}>
                            <input
                                type="checkbox"
                                id="edit-property-available"
                                name="is_available"
                                checked={formData.is_available}
                                onChange={handleChange}
                            />
                            <label htmlFor="edit-property-available">
                                Available for listing
                            </label>
                        </div>
                    </section>

                    {/* PROPERTY LOCATION */}
                    <section className="edit-property-section">
                        <div className="edit-property-section-heading">
                            <h2>Property Location</h2>
                            <p>Adjust your property's position using the map.</p>
                        </div>

                        <div className="edit-property-location">
                            <LocationPicker
                                latitude={formData.latitude}
                                longitude={formData.longitude}
                                onLocationSelect={handleLocationSelect}
                            />
                        </div>
                    </section>

                    {/* EXISTING IMAGES */}
                    <section className="edit-property-section">
                        <div className="edit-property-section-heading">
                            <h2>Existing Photographs</h2>
                            <p>Manage photographs already uploaded for this property.</p>
                        </div>

                        {existingImages.length === 0 ? (
                            <div className="edit-property-no-images">
                                No images uploaded yet.
                            </div>
                        ) : (
                            <div className="edit-property-image-grid">
                                {existingImages.map((image) => (
                                    <div
                                        className="edit-property-image-card"
                                        key={image.id}
                                    >
                                        <img
                                            src={image.image}
                                            alt="Property"
                                            loading="lazy"
                                            decoding="async"
                                        />

                                        <button
                                            type="button"
                                            className="edit-property-image-button"
                                            disabled={saving}
                                            onClick={() => deleteExistingImage(image.id)}
                                        >
                                            <Trash2 size={14} />
                                            Delete Image
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* ADD MORE IMAGES */}
                    <section className="edit-property-section">
                        <div className="edit-property-section-heading">
                            <h2>Add More Photographs</h2>
                            <p>Upload additional photographs for your listing.</p>
                        </div>

                        <label className="edit-property-upload">
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageChange}
                            />
                            <p>
                                Select multiple additional property photographs.
                            </p>
                        </label>

                        {newImages.length > 0 && (
                            <>
                                <div className="edit-property-image-grid">
                                    {newImages.map((image, index) => (
                                        <div
                                            className="edit-property-image-card"
                                            key={image.id}
                                        >
                                            <img
                                                src={image.preview}
                                                alt={`New property image ${index + 1}`}
                                            />

                                            <button
                                                type="button"
                                                className="edit-property-image-button"
                                                disabled={saving}
                                                onClick={() => removeNewImage(image.id)}
                                            >
                                                <Trash2 size={14} />
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <p className="edit-property-image-count">
                                    {newImages.length} new image(s) selected
                                </p>
                            </>
                        )}
                    </section>

                    {error && (
                        <div className="edit-property-error">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="edit-property-submit"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <LoaderCircle size={18} />
                                Updating Property...
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                Update Property
                            </>
                        )}
                    </button>

                </form>
            </div>
        </div>
    );

}

export default EditProperty;
