
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import LocationPicker from '../components/LocationPicker';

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
        return <p>Loading property...</p>;
    }

    return (
        <div
            className="container"
            style={{ padding: '40px 0', maxWidth: '700px' }}
        >
            <h1>Edit Property</h1>

            <form onSubmit={handleSubmit}>

                <label>Property Title</label>
                <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Description</label>
                <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Location</label>
                <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>Select Property Location on Map</label>

                <LocationPicker
                    latitude={formData.latitude}
                    longitude={formData.longitude}
                    onLocationSelect={handleLocationSelect}
                />

                <br /><br />

                <label>Listing Purpose</label>
                <select
                    name="listing_type"
                    value={formData.listing_type}
                    onChange={handleChange}
                >
                    <option value="rent">For Rent</option>
                    <option value="sale">For Sale</option>
                </select>

                <br /><br />

                {formData.listing_type === 'rent' ? (
                    <>
                        <label>Monthly Rent (₹)</label>
                        <input
                            type="number"
                            name="rent"
                            value={formData.rent}
                            onChange={handleChange}
                            required
                        />
                    </>
                ) : (
                    <>
                        <label>Sale Price (₹)</label>
                        <input
                            type="number"
                            name="sale_price"
                            value={formData.sale_price}
                            onChange={handleChange}
                            required
                        />
                    </>
                )}

                <br /><br />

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

                <br /><br />

                {formData.property_type !== 'plot' && (
                    <>
                        <label>Bedrooms</label>
                        <input
                            type="number"
                            name="bedrooms"
                            value={formData.bedrooms}
                            onChange={handleChange}
                            required
                        />

                        <br /><br />

                        <label>Bathrooms</label>
                        <input
                            type="number"
                            name="bathrooms"
                            value={formData.bathrooms}
                            onChange={handleChange}
                            required
                        />

                        <br /><br />
                    </>
                )}

                <label>Area (sq. ft.)</label>
                <input
                    type="number"
                    name="area_sqft"
                    value={formData.area_sqft}
                    onChange={handleChange}
                    required
                />

                <br /><br />

                <label>
                    <input
                        type="checkbox"
                        name="is_available"
                        checked={formData.is_available}
                        onChange={handleChange}
                    />
                    {' '}Available for listing
                </label>

                <br /><br />

                <hr />

                <h3>Existing Property Images</h3>

                {existingImages.length === 0 ? (
                    <p>No images uploaded yet.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                            gap: '12px',
                            margin: '15px 0 25px',
                        }}
                    >
                        {existingImages.map((image) => (
                            <div
                                key={image.id}
                                style={{
                                    border: '1px solid #ddd',
                                    borderRadius: '8px',
                                    overflow: 'hidden',
                                }}
                            >
                                <img
                                    src={image.image}
                                    decoding="async"
                                    loading="lazy"
                                    alt="Property"
                                    style={{
                                        width: '100%',
                                        height: '120px',
                                        objectFit: 'cover',
                                        display: 'block',
                                    }}
                                />

                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() =>
                                        deleteExistingImage(image.id)
                                    }
                                    style={{
                                        width: '100%',
                                        padding: '7px',
                                        background: '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        cursor: 'pointer',
                                    }}
                                >
                                    Delete Image
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <hr />

                <h3>Add More Property Images</h3>

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                />

                <p style={{ color: '#666', margin: '8px 0 15px' }}>
                    Select multiple additional property photos.
                </p>

                {newImages.length > 0 && (
                    <>
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                                gap: '12px',
                                marginBottom: '15px',
                            }}
                        >
                            {newImages.map((image, index) => (
                                <div
                                    key={image.id}
                                    style={{
                                        border: '1px solid #ddd',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                    }}
                                >
                                    <img
                                        src={image.preview}
                                        alt={`New property image ${index + 1}`}
                                        style={{
                                            width: '100%',
                                            height: '120px',
                                            objectFit: 'cover',
                                            display: 'block',
                                        }}
                                    />

                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                            removeNewImage(image.id)
                                        }
                                        style={{
                                            width: '100%',
                                            padding: '7px',
                                            background: '#dc3545',
                                            color: 'white',
                                            border: 'none',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        <p>
                            {newImages.length} new image(s) selected
                        </p>
                    </>
                )}

                <br />

                {error && (
                    <p style={{ color: 'red', marginBottom: '15px' }}>
                        {error}
                    </p>
                )}

                <button type="submit" disabled={saving}>
                    {saving ? 'Updating Property...' : 'Update Property'}
                </button>

            </form>
        </div>
    );
}

export default EditProperty;
