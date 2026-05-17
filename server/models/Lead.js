/**
 * models/Lead.js
 * Mongoose model for storing lead intake data and audit report status.
 * Tracks the full lifecycle: submission → scraping → AI → PDF → email.
 */

const mongoose = require('mongoose');

const LeadSchema = new mongoose.Schema(
  {
    // ── Core Lead Information ──────────────────────────────────
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [200, 'Company name cannot exceed 200 characters'],
    },
    website: {
      type: String,
      required: [true, 'Website URL is required'],
      trim: true,
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },

    // ── Scraped Company Data ──────────────────────────────────
    scrapedData: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      headings: [{ type: String }],
      paragraphs: [{ type: String }],
      services: [{ type: String }],
      socialLinks: { type: Map, of: String },
      scrapedAt: { type: Date },
      scrapingFailed: { type: Boolean, default: false },
      scrapingError: { type: String, default: '' },
    },

    // ── AI-Generated Report ───────────────────────────────────
    aiReport: {
      executiveSummary: { type: String, default: '' },
      companyUnderstanding: { type: String, default: '' },
      painPoints: [{ type: String }],
      automationOpportunities: [{ type: String }],
      websiteImprovements: [{ type: String }],
      growthRecommendations: [{ type: String }],
      outreachInsights: { type: String, default: '' },
      generatedAt: { type: Date },
      aiFailed: { type: Boolean, default: false },
      aiError: { type: String, default: '' },
    },

    // ── PDF Report ─────────────────────────────────────────────
    pdfReport: {
      reportId: { type: String },
      filePath: { type: String },
      fileName: { type: String },
      generatedAt: { type: Date },
      pdfFailed: { type: Boolean, default: false },
      pdfError: { type: String, default: '' },
    },

    // ── Email Delivery ─────────────────────────────────────────
    emailDelivery: {
      sentAt: { type: Date },
      messageId: { type: String },
      emailFailed: { type: Boolean, default: false },
      emailError: { type: String, default: '' },
    },

    // ── Bonus Integrations ─────────────────────────────────────
    googleSheets: {
      rowAppended: { type: Boolean, default: false },
      appendedAt: { type: Date },
      error: { type: String, default: '' },
    },
    googleDrive: {
      fileId: { type: String },
      fileUrl: { type: String },
      uploadedAt: { type: Date },
      error: { type: String, default: '' },
    },

    // ── Workflow Status ─────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'partial', 'failed'],
      default: 'pending',
    },

    // ── Metadata ───────────────────────────────────────────────
    ipAddress: { type: String },
    userAgent: { type: String },
    processingTimeMs: { type: Number },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: workflow completion percentage
LeadSchema.virtual('completionPercentage').get(function () {
  const steps = [
    !!this.scrapedData?.scrapedAt,
    !!this.aiReport?.generatedAt,
    !!this.pdfReport?.generatedAt,
    !!this.emailDelivery?.sentAt,
  ];
  const completed = steps.filter(Boolean).length;
  return Math.round((completed / steps.length) * 100);
});

// Index for fast lookup by email and status
LeadSchema.index({ email: 1 });
LeadSchema.index({ status: 1 });
LeadSchema.index({ createdAt: -1 });

const Lead = mongoose.model('Lead', LeadSchema);

module.exports = Lead;
