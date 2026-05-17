/**
 * routes/leadRoutes.js
 * API routes for lead intake and status tracking.
 */

const express = require('express');
const router = express.Router();
const { leadValidationRules, handleValidationErrors } = require('../middleware/validateLead');
const { submitLead, getLeadStatus, getAllLeads } = require('../controllers/leadController');

// POST /api/leads — Submit a new lead
router.post('/', leadValidationRules, handleValidationErrors, submitLead);

// GET /api/leads — List all leads (admin)
router.get('/', getAllLeads);

// GET /api/leads/:id — Get lead status by ID
router.get('/:id', getLeadStatus);

module.exports = router;
