// Helper utility to replace hardcoded localhost URLs
// This file provides functions to construct API URLs dynamically

import { getApiEndpoint, BACKEND_URL } from '../config/api';

/**
 * Get the full API endpoint URL
 * @param {string} endpoint - The API endpoint path (e.g., 'login/', 'get-students/')
 * @returns {string} - Full API URL
 */
export const getFullApiUrl = (endpoint) => {
  return getApiEndpoint(endpoint);
};

/**
 * Get media file URL
 * @param {string} mediaPath - The media file path
 * @returns {string} - Full media URL
 */
export const getMediaUrl = (mediaPath) => {
  if (!mediaPath) return '';
  // If it's already a full URL, return as is
  if (mediaPath.startsWith('http')) return mediaPath;
  // Remove leading slash if present
  const cleanPath = mediaPath.startsWith('/') ? mediaPath.slice(1) : mediaPath;
  return `${BACKEND_URL}/${cleanPath}`;
};

export default {
  getFullApiUrl,
  getMediaUrl,
};
