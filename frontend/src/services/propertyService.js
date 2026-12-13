
import api from './api';

// Get all available properties
export const getProperties = async () => {
  const response = await api.get('properties/');
  return response.data;
};

// Get properties belonging to the logged-in customer
export const getMyProperties = async () => {
  const response = await api.get('properties/my-properties/');
  return response.data;
};

// Legacy function retained for existing components
export const getOwnerProperties = getMyProperties;
