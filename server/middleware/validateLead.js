/**
 * middleware/validateLead.js
 * Express-validator middleware for lead form validation.
 * Validates required fields, email format, URL format, and length constraints.
 */

const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

/**
 * Validation rules for lead submission.
 * Each rule provides a clear, user-friendly error message.
 */
const leadValidationRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail()
    .isLength({ max: 255 }).withMessage('Email is too long.'),

  body('company')
    .trim()
    .notEmpty().withMessage('Company name is required.')
    .isLength({ min: 2, max: 200 }).withMessage('Company name must be between 2 and 200 characters.'),

  body('website')
    .trim()
    .notEmpty().withMessage('Company website URL is required.')
    .custom((value) => {
      // Allow with or without protocol
      const urlToTest = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      try {
        new URL(urlToTest);
        return true;
      } catch {
        throw new Error('Please provide a valid website URL (e.g., https://example.com).');
      }
    }),

  body('industry')
    .trim()
    .notEmpty().withMessage('Industry is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Industry must be between 2 and 100 characters.'),

  body('message')
    .trim()
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 2000 }).withMessage('Message cannot exceed 2000 characters.'),
];

/**
 * Middleware that runs after validation rules.
 * If there are validation errors, returns 422 with structured error details.
 * Otherwise calls next() to continue to the controller.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    logger.warn('Lead validation failed:', {
      errors: errors.array(),
      body: { ...req.body, message: '[truncated]' },
    });

    return res.status(422).json({
      success: false,
      message: 'Validation failed. Please correct the errors and try again.',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
        value: err.value,
      })),
    });
  }

  next();
};

module.exports = {
  leadValidationRules,
  handleValidationErrors,
};
