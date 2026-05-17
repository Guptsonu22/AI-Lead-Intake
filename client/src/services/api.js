// src/services/api.js
// Centralized API service using Axios for all backend communication.

import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for global error normalization
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected error occurred. Please try again.';
    const errors = error?.response?.data?.errors || [];
    return Promise.reject({ message, errors, status: error?.response?.status });
  }
);

/**
 * Submits a new lead intake form.
 * @param {Object} formData - { name, email, company, website, industry, message }
 * @returns {Promise<{ success, message, leadId }>}
 */
export const submitLead = (formData) => api.post('/leads', formData);

/**
 * Fetches the processing status of a submitted lead.
 * @param {string} leadId - MongoDB ObjectId of the lead.
 */
export const getLeadStatus = (leadId) => api.get(`/leads/${leadId}`);

export default api;
