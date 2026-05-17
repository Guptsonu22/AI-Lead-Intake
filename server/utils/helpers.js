/**
 * utils/helpers.js
 * Reusable utility functions used across the application.
 */

// uuid v9 uses named export, v11 uses default — handle both
let uuidv4;
try {
  uuidv4 = require('uuid').v4;
} catch {
  uuidv4 = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Normalizes a URL by ensuring it has a protocol prefix.
 * @param {string} url - Raw URL string from user input.
 * @returns {string} - URL with https:// prefix if missing.
 */
const normalizeUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
};

/**
 * Extracts the root domain name from a URL for display purposes.
 * @param {string} url - Full URL.
 * @returns {string} - Domain name (e.g., "example.com").
 */
const extractDomain = (url) => {
  try {
    const { hostname } = new URL(url);
    return hostname.replace('www.', '');
  } catch {
    return url;
  }
};

/**
 * Generates a unique report ID with a prefix.
 * @returns {string} - Unique report identifier.
 */
const generateReportId = () => {
  return `RPT-${uuidv4().slice(0, 8).toUpperCase()}`;
};

/**
 * Sanitizes text for safe inclusion in HTML/PDF templates.
 * @param {string} text - Raw text input.
 * @returns {string} - Sanitized text.
 */
const sanitizeText = (text) => {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * Truncates text to a maximum length, appending "..." if truncated.
 * @param {string} text - Input text.
 * @param {number} maxLength - Maximum character length.
 * @returns {string} - Truncated or original text.
 */
const truncateText = (text, maxLength = 200) => {
  if (!text || text.length <= maxLength) return text || '';
  return text.substring(0, maxLength).trim() + '...';
};

/**
 * Formats a date to a human-readable string.
 * @param {Date|string} date - Date to format.
 * @returns {string} - Formatted date string.
 */
const formatDate = (date) => {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

/**
 * Formats a date with time.
 * @param {Date|string} date - Date to format.
 * @returns {string} - Formatted date-time string.
 */
const formatDateTime = (date) => {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
};

/**
 * Wraps an async function with retry logic.
 * @param {Function} fn - Async function to retry.
 * @param {number} maxRetries - Maximum number of retries.
 * @param {number} delayMs - Delay between retries in milliseconds.
 * @param {string} operationName - Name for logging purposes.
 * @returns {Promise<any>} - Result of the function.
 */
const withRetry = async (fn, maxRetries = 3, delayMs = 1500, operationName = 'operation') => {
  const logger = require('./logger');

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      logger.warn(`${operationName} failed (attempt ${attempt}/${maxRetries}): ${error.message}`);

      if (attempt === maxRetries) {
        logger.error(`${operationName} failed after ${maxRetries} attempts.`);
        throw error;
      }

      // Exponential backoff
      const backoff = delayMs * Math.pow(2, attempt - 1);
      logger.info(`Retrying ${operationName} in ${backoff}ms...`);
      await new Promise((res) => setTimeout(res, backoff));
    }
  }
};

/**
 * Converts an array of strings to a bulleted HTML list.
 * @param {string[]} items - Array of text items.
 * @returns {string} - HTML list string.
 */
const toHtmlList = (items) => {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return '<li>No data available</li>';
  }
  return items.map((item) => `<li>${sanitizeText(String(item))}</li>`).join('');
};

module.exports = {
  normalizeUrl,
  extractDomain,
  generateReportId,
  sanitizeText,
  truncateText,
  formatDate,
  formatDateTime,
  withRetry,
  toHtmlList,
};
