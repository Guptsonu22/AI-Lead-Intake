/**
 * services/pdfService.js
 * Generates a McKinsey-style consulting PDF report using Puppeteer-core.
 * Uses the system-installed Edge or Chrome browser — no Chromium download needed.
 */

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { generateReportId, formatDateTime, sanitizeText, toHtmlList } = require('../utils/helpers');
const logger = require('../utils/logger');

const PDF_OUTPUT_DIR = path.resolve(process.env.PDF_OUTPUT_DIR || './generated_pdfs');
const TEMPLATE_PATH = path.resolve(__dirname, '../../templates/reportTemplate.html');

/**
 * Detects the path of an installed browser on the current OS.
 * Priority: Edge → Chrome (Windows), Chrome → Chromium (Mac/Linux)
 */
const getBrowserExecutablePath = () => {
  const platform = process.platform;

  if (platform === 'win32') {
    const windowsPaths = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
    for (const p of windowsPaths) {
      if (fs.existsSync(p)) {
        logger.info(`🌐 Using browser: ${p}`);
        return p;
      }
    }
  }

  if (platform === 'darwin') {
    const macPaths = [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ];
    for (const p of macPaths) {
      if (fs.existsSync(p)) return p;
    }
  }

  if (platform === 'linux') {
    const linuxPaths = [
      '/usr/bin/google-chrome',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
      '/snap/bin/chromium',
    ];
    for (const p of linuxPaths) {
      if (fs.existsSync(p)) return p;
    }
  }

  throw new Error(
    'No compatible browser found. Please install Google Chrome or Microsoft Edge.\n' +
    'On Windows, Edge is usually at: C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  );
};

/**
 * Reads the HTML template file.
 */
const loadTemplate = () => {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`PDF template not found at: ${TEMPLATE_PATH}`);
  }
  return fs.readFileSync(TEMPLATE_PATH, 'utf-8');
};

/**
 * Replaces all {{PLACEHOLDER}} tokens in the template with report data.
 */
const populateTemplate = (template, lead, aiReport, scrapedData, reportId) => {
  const replacements = {
    '{{REPORT_ID}}': sanitizeText(reportId),
    '{{GENERATED_AT}}': formatDateTime(new Date()),
    '{{COMPANY_NAME}}': sanitizeText(lead.company),
    '{{CONTACT_NAME}}': sanitizeText(lead.name),
    '{{CONTACT_EMAIL}}': sanitizeText(lead.email),
    '{{INDUSTRY}}': sanitizeText(lead.industry),
    '{{WEBSITE}}': sanitizeText(lead.website),
    '{{EXECUTIVE_SUMMARY}}': sanitizeText(aiReport.executiveSummary || ''),
    '{{COMPANY_UNDERSTANDING}}': sanitizeText(aiReport.companyUnderstanding || ''),
    '{{PAIN_POINTS_LIST}}': toHtmlList(aiReport.painPoints || []),
    '{{AUTOMATION_LIST}}': toHtmlList(aiReport.automationOpportunities || []),
    '{{WEBSITE_IMPROVEMENTS_LIST}}': toHtmlList(aiReport.websiteImprovements || []),
    '{{GROWTH_RECOMMENDATIONS_LIST}}': toHtmlList(aiReport.growthRecommendations || []),
    '{{OUTREACH_INSIGHTS}}': sanitizeText(aiReport.outreachInsights || ''),
    '{{WEBSITE_TITLE}}': sanitizeText(scrapedData.title || 'Not available'),
    '{{WEBSITE_DESCRIPTION}}': sanitizeText(scrapedData.description || 'Not available'),
    '{{SCRAPING_STATUS}}': scrapedData.scrapingFailed
      ? '⚠️ Website data partially unavailable — analysis based on industry intelligence'
      : '✅ Website successfully analyzed',
  };

  let populated = template;
  for (const [key, value] of Object.entries(replacements)) {
    populated = populated.replaceAll(key, value);
  }
  return populated;
};

/**
 * Main PDF generation function.
 * @param {Object} lead - Lead data.
 * @param {Object} aiReport - AI-generated report sections.
 * @param {Object} scrapedData - Scraped website data.
 * @returns {Promise<Object>} - { reportId, filePath, fileName } or error info.
 */
const generatePDF = async (lead, aiReport, scrapedData) => {
  const reportId = generateReportId();
  const safeName = lead.company.replace(/[^a-z0-9]/gi, '_').slice(0, 30);
  const fileName = `AI-Audit-${safeName}-${reportId}.pdf`;
  const filePath = path.join(PDF_OUTPUT_DIR, fileName);

  // Ensure output directory exists
  if (!fs.existsSync(PDF_OUTPUT_DIR)) {
    fs.mkdirSync(PDF_OUTPUT_DIR, { recursive: true });
  }

  logger.info(`📄 Generating PDF: ${fileName}`);

  let browser = null;
  try {
    const executablePath = getBrowserExecutablePath();
    const template = loadTemplate();
    const html = populateTemplate(template, lead, aiReport, scrapedData, reportId);

    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
      ],
    });

    const page = await browser.newPage();

    // Set content and wait for fonts/images to load
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });
    await new Promise((res) => setTimeout(res, 500)); // Extra settle time

    await page.pdf({
      path: filePath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
      displayHeaderFooter: false,
    });

    logger.info(`✅ PDF saved: ${filePath}`);
    return {
      reportId,
      filePath,
      fileName,
      generatedAt: new Date(),
      pdfFailed: false,
    };

  } catch (error) {
    logger.error(`❌ PDF generation failed: ${error.message}`);
    return {
      reportId,
      filePath: null,
      fileName: null,
      generatedAt: new Date(),
      pdfFailed: true,
      pdfError: error.message,
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
};

module.exports = { generatePDF };
