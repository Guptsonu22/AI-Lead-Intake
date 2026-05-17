/**
 * services/sheetsService.js
 * Appends lead data to Google Sheets. googleapis is loaded lazily
 * so a failure here never crashes the server at startup.
 */

const fs = require('fs');
const logger = require('../utils/logger');


/**
 * Creates an authenticated Google Sheets client using service account credentials.
 */
const getAuthClient = () => {
  const { google } = require('googleapis'); // lazy load — avoids startup crash
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH;

  if (!keyPath || !fs.existsSync(keyPath)) {
    throw new Error('Google Service Account key file not found. Set GOOGLE_SERVICE_ACCOUNT_KEY_PATH.');
  }

  const credentials = JSON.parse(fs.readFileSync(keyPath, 'utf-8'));

  return new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
};

/**
 * Appends a lead row to the configured Google Sheet.
 * Expected sheet columns: Timestamp | Name | Email | Company | Website | Industry | Status | Report ID
 *
 * @param {Object} lead - Lead data from MongoDB.
 * @param {string} reportId - The generated report ID.
 * @returns {Promise<Object>} - Success or error info.
 */
const appendLeadToSheets = async (lead, reportId) => {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

  if (!spreadsheetId) {
    logger.warn('GOOGLE_SHEETS_SPREADSHEET_ID not set — skipping Sheets integration.');
    return { rowAppended: false, error: 'Spreadsheet ID not configured' };
  }

  try {
    logger.info(`📊 Appending lead to Google Sheets: ${lead.email}`);

    const auth = getAuthClient();
    const sheets = google.sheets({ version: 'v4', auth });

    const row = [
      new Date().toISOString(),
      lead.name,
      lead.email,
      lead.company,
      lead.website,
      lead.industry,
      lead.status || 'completed',
      reportId || 'N/A',
      lead.message || '',
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'Sheet1!A:I',
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [row] },
    });

    logger.info(`✅ Lead appended to Google Sheets for: ${lead.email}`);
    return { rowAppended: true, appendedAt: new Date() };

  } catch (error) {
    logger.error(`❌ Google Sheets append failed: ${error.message}`);
    return { rowAppended: false, error: error.message };
  }
};

module.exports = { appendLeadToSheets };
