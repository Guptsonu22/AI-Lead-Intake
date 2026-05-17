/**
 * services/scraperService.js
 * Web scraping service using Axios + Cheerio.
 * Extracts: title, meta description, headings, paragraphs, services, and social links.
 * Includes timeout, retry, and graceful fallback handling for blocked/empty websites.
 */

const axios = require('axios');
const cheerio = require('cheerio');
const { normalizeUrl, truncateText } = require('../utils/helpers');
const { withRetry } = require('../utils/helpers');
const logger = require('../utils/logger');

// Realistic browser User-Agent to reduce bot detection
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const AXIOS_TIMEOUT_MS = 15000; // 15 seconds
const MAX_PARAGRAPHS = 8;
const MAX_HEADINGS = 10;

/**
 * Known social media platform patterns for link detection.
 */
const SOCIAL_PLATFORMS = {
  linkedin: /linkedin\.com/i,
  twitter: /twitter\.com|x\.com/i,
  facebook: /facebook\.com/i,
  instagram: /instagram\.com/i,
  youtube: /youtube\.com/i,
  github: /github\.com/i,
};

/**
 * Fetches raw HTML from a URL with retry logic.
 * @param {string} url - Target URL.
 * @returns {Promise<string>} - Raw HTML string.
 */
const fetchHtml = async (url) => {
  return withRetry(
    async () => {
      const response = await axios.get(url, {
        timeout: AXIOS_TIMEOUT_MS,
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        maxRedirects: 5,
      });
      return response.data;
    },
    3,       // max 3 retries
    2000,    // 2s base delay
    `Scrape ${url}`
  );
};

/**
 * Extracts social media links from all anchor tags.
 * @param {CheerioAPI} $ - Cheerio instance.
 * @returns {Object} - Map of platform name to URL.
 */
const extractSocialLinks = ($) => {
  const socials = {};
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    for (const [platform, pattern] of Object.entries(SOCIAL_PLATFORMS)) {
      if (pattern.test(href) && !socials[platform]) {
        socials[platform] = href.startsWith('http') ? href : `https:${href}`;
      }
    }
  });
  return socials;
};

/**
 * Extracts service-related keywords from common website patterns.
 * Looks for: service lists, feature sections, what-we-do blocks.
 * @param {CheerioAPI} $ - Cheerio instance.
 * @returns {string[]} - Array of service strings.
 */
const extractServices = ($) => {
  const services = new Set();

  // Common selectors for service lists
  const serviceSelectors = [
    '.services li',
    '.service-list li',
    '.features li',
    '.offerings li',
    '[class*="service"] li',
    '[class*="feature"] li',
    '[id*="service"] li',
    '[id*="feature"] li',
    '.what-we-do li',
    '.solutions li',
  ];

  serviceSelectors.forEach((selector) => {
    $(selector).each((_, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 3 && text.length < 150) {
        services.add(text);
      }
    });
  });

  // Also extract from headings that mention services
  $('h2, h3, h4').each((_, el) => {
    const text = $(el).text().trim();
    if (
      /service|solution|feature|offer|product|we do|provide|speciali/i.test(text) &&
      text.length < 100
    ) {
      services.add(text);
    }
  });

  return Array.from(services).slice(0, 10);
};

/**
 * Main scraper function — orchestrates HTML fetching and data extraction.
 * Returns a structured object or a fallback object if scraping fails.
 *
 * @param {string} rawUrl - Raw URL from user input.
 * @returns {Promise<Object>} - Scraped data or fallback with error flag.
 */
const scrapeWebsite = async (rawUrl) => {
  const url = normalizeUrl(rawUrl);
  logger.info(`🔍 Scraping website: ${url}`);

  const startTime = Date.now();

  try {
    const html = await fetchHtml(url);

    if (!html || html.length < 100) {
      throw new Error('Received empty or too-short HTML response');
    }

    const $ = cheerio.load(html);

    // Remove scripts, styles, nav, footer for cleaner text extraction
    $('script, style, nav, footer, header, noscript, iframe, [class*="cookie"], [class*="banner"]').remove();

    // ── Extract Title ─────────────────────────────────────────
    const title =
      $('title').first().text().trim() ||
      $('meta[property="og:title"]').attr('content')?.trim() ||
      '';

    // ── Extract Meta Description ──────────────────────────────
    const description =
      $('meta[name="description"]').attr('content')?.trim() ||
      $('meta[property="og:description"]').attr('content')?.trim() ||
      '';

    // ── Extract Headings ──────────────────────────────────────
    const headings = [];
    $('h1, h2, h3').each((i, el) => {
      if (i >= MAX_HEADINGS) return false;
      const text = $(el).text().trim().replace(/\s+/g, ' ');
      if (text && text.length > 3 && text.length < 200) {
        headings.push(text);
      }
    });

    // ── Extract Paragraphs ─────────────────────────────────────
    const paragraphs = [];
    $('p').each((i, el) => {
      if (i >= MAX_PARAGRAPHS) return false;
      const text = $(el).text().trim().replace(/\s+/g, ' ');
      if (text && text.length > 40) {
        paragraphs.push(truncateText(text, 400));
      }
    });

    // ── Extract Services ──────────────────────────────────────
    const services = extractServices($);

    // ── Extract Social Links ──────────────────────────────────
    const socialLinks = extractSocialLinks($);

    const elapsed = Date.now() - startTime;
    logger.info(`✅ Scraping completed in ${elapsed}ms for: ${url}`);

    return {
      title,
      description,
      headings,
      paragraphs,
      services,
      socialLinks,
      scrapedAt: new Date(),
      scrapingFailed: false,
    };

  } catch (error) {
    const elapsed = Date.now() - startTime;
    logger.warn(`⚠️ Scraping failed for ${url} after ${elapsed}ms: ${error.message}`);

    // Return graceful fallback — AI will still generate insights with the user-provided data
    return {
      title: '',
      description: '',
      headings: [],
      paragraphs: [],
      services: [],
      socialLinks: {},
      scrapedAt: new Date(),
      scrapingFailed: true,
      scrapingError: error.message,
    };
  }
};

module.exports = { scrapeWebsite };
