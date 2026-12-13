
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import LocationPicker from '../components/LocationPicker';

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

    // Clean up preview URLs when images change or the page closes.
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

        const validFiles = selectedFiles.filter((file) => {
            return file.type.startsWith('image/');
        });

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

        // Allow selecting the same file again if needed.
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

            // Upload all selected images together.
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
        <div
            className="container"
            style={{ padding: '40px 0', maxWidth: '700px' }}
        >
            <h1>Add New Property</h1>

            <p style={{ margin: '10px 0 25px' }}>
                Enter your property details below.
            </p>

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
                    <option value="villa">Villa</option>
                    <option value="pg">PG</option>
                    <option value="room">Room</option>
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

                <label>Property Images</label>

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                />

                <p style={{ color: '#666', margin: '8px 0 15px' }}>
                    You can select multiple photos of your property.
                </p>

                {images.length > 0 && (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                            gap: '12px',
                            marginBottom: '20px',
                        }}
                    >
                        {images.map((image, index) => (
                            <div
                                key={image.id}
                                style={{
                                    position: 'relative',
                                    border: '1px solid #ddd',
                                    borderRadius: '8px',
                                    overflow: 'hidden',
                                }}
                            >
                                <img
                                    src={image.preview}
                                    alt={`Property preview ${index + 1}`}
                                    decoding="async"
                                    style={{
                                        width: '100%',
                                        height: '120px',
                                        objectFit: 'cover',
                                        display: 'block',
                                    }}
                                />

                                <button
                                    type="button"
                                    onClick={() => removeImage(image.id)}
                                    disabled={loading}
                                    style={{
                                        width: '100%',
                                        padding: '7px',
                                        background: '#dc3545',
                                        color: '#fff',
                                        border: 'none',
                                        cursor: 'pointer',
                                    }}
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {images.length > 0 && (
                    <p style={{ marginBottom: '15px' }}>
                        {images.length} image(s) selected
                    </p>
                )}

                {error && (
                    <p style={{ color: 'red', marginBottom: '15px' }}>
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading}>
                    {loading ? 'Adding Property...' : 'Add Property'}
                </button>

            </form>
        </div>
    );
}

export default AddProperty;
