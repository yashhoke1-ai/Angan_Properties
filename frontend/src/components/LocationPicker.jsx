
import { useEffect, useState, useRef } from 'react';
import {
    MapContainer,
    TileLayer,
    Marker,
    useMapEvents,
    useMap,
} from 'react-leaflet';
import L from 'leaflet';

import 'leaflet/dist/leaflet.css';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

const defaultCenter = [20.5937, 78.9629];

function MapClickHandler({ onLocationSelect }) {
    useMapEvents({
        click(event) {
            onLocationSelect({
                latitude: event.latlng.lat,
                longitude: event.latlng.lng,
            });
        },
    });

    return null;
}

function RecenterMap({ latitude, longitude }) {
    const map = useMap();

    useEffect(() => {
        if (latitude != null && longitude != null) {
            map.setView([latitude, longitude], 16);
        }
    }, [latitude, longitude, map]);

    return null;
}

function LocationPicker({
    latitude,
    longitude,
    onLocationSelect,
}) {
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationError, setLocationError] = useState('');
    const [addressLoading, setAddressLoading] = useState(false);
    const [addressError, setAddressError] = useState('');

    const latestRequest = useRef(0);

    const hasCoordinates =
        latitude !== '' &&
        longitude !== '' &&
        latitude != null &&
        longitude != null;

    const position = hasCoordinates
        ? [Number(latitude), Number(longitude)]
        : null;

    const center = position || defaultCenter;

    // Convert coordinates into a readable address.
    const reverseGeocode = async ({ latitude, longitude }) => {
        const requestId = ++latestRequest.current;

        setAddressLoading(true);
        setAddressError('');

        try {
            const url = new URL(
                'https://nominatim.openstreetmap.org/reverse'
            );

            url.searchParams.set('format', 'jsonv2');
            url.searchParams.set('lat', latitude);
            url.searchParams.set('lon', longitude);
            url.searchParams.set('zoom', '18');
            url.searchParams.set('addressdetails', '1');

            const response = await fetch(url.toString(), {
                headers: {
                    'Accept-Language': 'en',
                },
            });

            if (!response.ok) {
                throw new Error('Address lookup failed.');
            }

            const data = await response.json();

            if (!data.display_name) {
                throw new Error('No readable address found.');
            }

            // Ignore older requests if the user selected another location.
            if (requestId === latestRequest.current) {
                onLocationSelect({
                    latitude,
                    longitude,
                    address: data.display_name,
                });
            }

        } catch (error) {
            if (requestId === latestRequest.current) {
                console.error('Address lookup error:', error);
                setAddressError(
                    'Could not find the address. You can enter it manually.'
                );
            }
        } finally {
            if (requestId === latestRequest.current) {
                setAddressLoading(false);
            }
        }
    };

    // Handle GPS and manual map selection.
    const selectLocation = ({ latitude, longitude }) => {
        onLocationSelect({
            latitude,
            longitude,
        });

        reverseGeocode({
            latitude,
            longitude,
        });
    };

    const handleCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocationError(
                'Your browser does not support location detection.'
            );
            return;
        }

        setLocationLoading(true);
        setLocationError('');

        navigator.geolocation.getCurrentPosition(
            (location) => {
                selectLocation({
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                });

                setLocationLoading(false);
            },
            (error) => {
                let message = 'Unable to detect your location.';

                if (error.code === 1) {
                    message =
                        'Location permission denied. Please allow location access in your browser.';
                } else if (error.code === 2) {
                    message =
                        'Your current location is unavailable. Please try again.';
                } else if (error.code === 3) {
                    message =
                        'Location request timed out. Please try again.';
                }

                setLocationError(message);
                setLocationLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }
        );
    };

    return (
        <div>
            <button
                type="button"
                onClick={handleCurrentLocation}
                disabled={locationLoading}
                style={{
                    marginBottom: '12px',
                    padding: '10px 16px',
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: locationLoading ? 'wait' : 'pointer',
                }}
            >
                {locationLoading
                    ? 'Detecting your location...'
                    : 'Use My Current Location'}
            </button>

            {locationError && (
                <p style={{ color: 'red', marginBottom: '12px' }}>
                    {locationError}
                </p>
            )}

            <p style={{ marginBottom: '10px' }}>
                Or click anywhere on the map to select the property location.
            </p>

            <MapContainer
                center={center}
                zoom={position ? 16 : 5}
                scrollWheelZoom={true}
                style={{
                    height: '400px',
                    width: '100%',
                    borderRadius: '10px',
                    border: '1px solid #ddd',
                }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapClickHandler
                    onLocationSelect={selectLocation}
                />

                {position && (
                    <Marker position={position} />
                )}

                <RecenterMap
                    latitude={latitude}
                    longitude={longitude}
                />
            </MapContainer>

            {addressLoading && (
                <p style={{ color: '#2563eb', marginTop: '10px' }}>
                    Finding property address...
                </p>
            )}

            {addressError && (
                <p style={{ color: '#d97706', marginTop: '10px' }}>
                    {addressError}
                </p>
            )}

            {position && (
                <p style={{ marginTop: '10px', color: 'green' }}>
                    Selected coordinates:
                    <br />
                    Latitude: {Number(latitude).toFixed(6)}
                    <br />
                    Longitude: {Number(longitude).toFixed(6)}
                </p>
            )}
        </div>
    );
}

export default LocationPicker;
