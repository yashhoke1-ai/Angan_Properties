
import { useEffect } from 'react';
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap,
} from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

const defaultCenter = [20.5937, 78.9629];

function MapBounds({ properties }) {
    const map = useMap();

    useEffect(() => {
        if (properties.length === 0) return;

        const bounds = L.latLngBounds(
            properties.map((property) => [
                Number(property.latitude),
                Number(property.longitude),
            ])
        );

        if (properties.length === 1) {
            map.setView(bounds.getCenter(), 14);
        } else {
            map.fitBounds(bounds, {
                padding: [40, 40],
                maxZoom: 14,
            });
        }
    }, [properties, map]);

    return null;
}

function PropertyMap({ properties = [] }) {
    const navigate = useNavigate();

    const mappedProperties = properties.filter((property) => {
        const latitude = Number(property.latitude);
        const longitude = Number(property.longitude);

        return (
            property.latitude !== null &&
            property.latitude !== '' &&
            property.longitude !== null &&
            property.longitude !== '' &&
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180
        );
    });

    const center = mappedProperties.length > 0
        ? [
            Number(mappedProperties[0].latitude),
            Number(mappedProperties[0].longitude),
        ]
        : defaultCenter;

    return (
        <div>
            {mappedProperties.length === 0 ? (
                <div style={{
                    padding: '40px 20px',
                    textAlign: 'center',
                    background: '#f8fafc',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                }}>
                    <h3>No mapped properties found</h3>
                    <p>
                        No matching properties have location coordinates yet.
                        Try List View or adjust your filters.
                    </p>
                </div>
            ) : (
                <>
                    <p style={{
                        marginBottom: '12px',
                        color: '#64748b',
                        fontSize: '14px',
                    }}>
                        Showing {mappedProperties.length} properties on the map.
                    </p>

                    <MapContainer
                        center={center}
                        zoom={5}
                        scrollWheelZoom={true}
                        style={{
                            height: '550px',
                            width: '100%',
                            borderRadius: '12px',
                            border: '1px solid #ddd',
                            zIndex: 1,
                        }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <MapBounds properties={mappedProperties} />

                        {mappedProperties.map((property) => {
                            const price = property.listing_type === 'sale'
                                ? property.sale_price
                                : property.rent;

                            return (
                                <Marker
                                    key={property.id}
                                    position={[
                                        Number(property.latitude),
                                        Number(property.longitude),
                                    ]}
                                >
                                    <Popup>
                                        <div style={{
                                            minWidth: '180px',
                                            maxWidth: '230px',
                                        }}>
                                            <strong style={{
                                                fontSize: '15px',
                                            }}>
                                                {property.title}
                                            </strong>

                                            <p style={{
                                                margin: '7px 0',
                                                color: '#64748b',
                                                fontSize: '12px',
                                            }}>
                                                {property.location}
                                            </p>

                                            <p style={{
                                                margin: '7px 0',
                                                color: '#2563eb',
                                                fontWeight: '700',
                                                fontSize: '15px',
                                            }}>
                                                ₹{Number(price || 0).toLocaleString('en-IN')}
                                                {property.listing_type === 'rent'
                                                    ? ' / month'
                                                    : ''}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(`/properties/${property.id}`)
                                                }
                                                style={{
                                                    padding: '8px 12px',
                                                    background: '#315f9f',
                                                    color: '#fff',
                                                    border: 'none',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                View Details
                                            </button>
                                        </div>
                                    </Popup>
                                </Marker>
                            );
                        })}
                    </MapContainer>
                </>
            )}
        </div>
    );
}

export default PropertyMap;

