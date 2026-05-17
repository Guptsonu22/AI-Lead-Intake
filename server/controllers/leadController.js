/**
 * controllers/leadController.js
 * Orchestrates the full AI Lead Intake workflow:
 * Submit → Validate → Save → Scrape → AI → PDF → Email → Sheets → Drive
 */

const Lead = require('../models/Lead');
const { scrapeWebsite } = require('../services/scraperService');
const { generateAIReport } = require('../services/aiService');
const { generatePDF } = require('../services/pdfService');
const { sendAuditEmail } = require('../services/emailService');
const { appendLeadToSheets } = require('../services/sheetsService');
const { uploadToDrive } = require('../services/driveService');
const { normalizeUrl } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * POST /api/leads
 * Accepts lead form submission and triggers the full automated workflow.
 * Returns immediately after saving the lead; processing happens asynchronously.
 */
const submitLead = async (req, res, next) => {
  const startTime = Date.now();

  try {
    const { name, email, company, website, industry, message } = req.body;

    // Normalize website URL
    const normalizedWebsite = normalizeUrl(website);

    // Create lead record in MongoDB
    const lead = await Lead.create({
      name,
      email,
      company,
      website: normalizedWebsite,
      industry,
      message: message || '',
      status: 'processing',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    logger.info(`✅ Lead saved: ${lead._id} for ${company} (${email})`);

    // Respond to client immediately — don't block on the processing
    res.status(201).json({
      success: true,
      message: 'Lead received! Your personalized AI audit report is being generated. Check your email shortly.',
      leadId: lead._id,
    });

    // ── Run full workflow asynchronously ──────────────────────
    processLeadWorkflow(lead).catch((err) => {
      logger.error(`Workflow error for lead ${lead._id}: ${err.message}`);
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Full async workflow — runs after HTTP response is sent.
 */
const processLeadWorkflow = async (lead) => {
  const startTime = Date.now();
  logger.info(`🔄 Starting workflow for lead: ${lead._id} (${lead.company})`);

  try {
    // ── STEP 1: Scrape Website ────────────────────────────────
    logger.info(`[1/6] Scraping: ${lead.website}`);
    const scrapedData = await scrapeWebsite(lead.website);
    lead.scrapedData = scrapedData;
    await lead.save();

    // ── STEP 2: Generate AI Report ────────────────────────────
    logger.info(`[2/6] Generating AI report for: ${lead.company}`);
    const aiReport = await generateAIReport(lead.toObject(), scrapedData);
    lead.aiReport = aiReport;
    await lead.save();

    // ── STEP 3: Generate PDF ──────────────────────────────────
    logger.info(`[3/6] Generating PDF for: ${lead.company}`);
    const pdfResult = await generatePDF(lead.toObject(), aiReport, scrapedData);
    lead.pdfReport = pdfResult;
    await lead.save();

    // ── STEP 4: Send Email ────────────────────────────────────
    logger.info(`[4/6] Sending email to: ${lead.email}`);
    const emailResult = await sendAuditEmail(lead.toObject(), pdfResult.filePath);
    lead.emailDelivery = emailResult;
    await lead.save();

    // ── STEP 5: Google Sheets (BONUS) ─────────────────────────
    logger.info(`[5/6] Appending to Google Sheets`);
    const sheetsResult = await appendLeadToSheets(lead.toObject(), pdfResult.reportId);
    lead.googleSheets = { rowAppended: sheetsResult.rowAppended, appendedAt: sheetsResult.appendedAt, error: sheetsResult.error || '' };
    await lead.save();

    // ── STEP 6: Google Drive Upload (BONUS) ───────────────────
    logger.info(`[6/6] Uploading PDF to Google Drive`);
    const driveResult = await uploadToDrive(pdfResult.filePath, pdfResult.fileName);
    if (driveResult.uploaded) {
      lead.googleDrive = { fileId: driveResult.fileId, fileUrl: driveResult.fileUrl, uploadedAt: driveResult.uploadedAt };
    }

    // ── Final status ──────────────────────────────────────────
    const hadFailures = scrapedData.scrapingFailed || aiReport.aiFailed || pdfResult.pdfFailed || emailResult.emailFailed;
    lead.status = hadFailures ? 'partial' : 'completed';
    lead.processingTimeMs = Date.now() - startTime;
    await lead.save();

    logger.info(`🎉 Workflow completed for ${lead.company} in ${lead.processingTimeMs}ms (status: ${lead.status})`);

  } catch (error) {
    logger.error(`💥 Workflow failed for lead ${lead._id}: ${error.message}`);
    lead.status = 'failed';
    await lead.save().catch(() => {});
  }
};

/**
 * GET /api/leads/:id
 * Returns the current status and data for a specific lead.
 */
const getLeadStatus = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id).select('-ipAddress -userAgent');

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found.' });
    }

    res.status(200).json({
      success: true,
      data: {
        leadId: lead._id,
        status: lead.status,
        completionPercentage: lead.completionPercentage,
        company: lead.company,
        email: lead.email,
        createdAt: lead.createdAt,
        steps: {
          scraped: !!lead.scrapedData?.scrapedAt,
          aiGenerated: !!lead.aiReport?.generatedAt,
          pdfGenerated: !!lead.pdfReport?.generatedAt,
          emailSent: !!lead.emailDelivery?.sentAt,
        },
        errors: {
          // Only surface email failure since it requires user action (SMTP config)
          emailSent: lead.emailDelivery?.emailFailed ? lead.emailDelivery.emailError : null,
          // AI & scraping use fallbacks — treat as soft warnings, not UI errors
          aiGenerated: null,
          pdfGenerated: lead.pdfReport?.pdfFailed ? 'PDF generation failed' : null,
          scraped: null,
        },
        warnings: {
          // Informational only — shown in logs, not as UI error badges
          aiUsedFallback: lead.aiReport?.aiFailed ? true : false,
          scrapingBlocked: lead.scrapedData?.scrapingFailed ? true : false,
        },
        driveUrl: lead.googleDrive?.fileUrl || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/leads
 * Returns paginated list of all leads (admin use).
 */
const getAllLeads = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      Lead.find()
        .select('name email company industry status createdAt completionPercentage')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Lead.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      data: { leads, total, page, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitLead, getLeadStatus, getAllLeads };
