// API Configuration for different environments
const getApiUrl = () => {
  // Check if we're in production mode
  if (import.meta.env.PROD) {
    return import.meta.env.VITE_API_URL || 'http://144.24.136.5:8001/api';
  }
  // Development mode
  return import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
};

const getBackendUrl = () => {
  // Check if we're in production mode
  if (import.meta.env.PROD) {
    return import.meta.env.VITE_BACKEND_URL || 'http://144.24.136.5:8001';
  }
  // Development mode
  return import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
};

export const API_URL = getApiUrl();
export const BACKEND_URL = getBackendUrl();

// Helper function to construct full API endpoint
export const getApiEndpoint = (path) => {
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  // Remove /api/ if already in path to avoid duplication
  const finalPath = cleanPath.startsWith('api/') ? cleanPath.slice(4) : cleanPath;
  return `${API_URL}/${finalPath}`;
};

export default {
  API_URL,
  BACKEND_URL,
  getApiEndpoint,
};
