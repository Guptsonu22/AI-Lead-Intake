/**
 * services/driveService.js
 * Uploads PDF reports to Google Drive using a service account.
 * googleapis is loaded lazily so it never crashes the server at startup.
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');


const getAuthClient = () => {
  const { google } = require('googleapis'); // lazy load — avoids startup crash
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH;

  if (!keyPath || !fs.existsSync(keyPath)) {
    throw new Error('Google Service Account key file not found.');
  }

  const credentials = JSON.parse(fs.readFileSync(keyPath, 'utf-8'));

  return new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.file'],
  });
};

/**
 * Uploads a PDF to Google Drive and makes it publicly readable.
 * @param {string} pdfPath - Absolute path to the PDF file.
 * @param {string} fileName - Display name in Google Drive.
 * @returns {Promise<Object>} - { fileId, fileUrl } or error info.
 */
const uploadToDrive = async (pdfPath, fileName) => {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!folderId) {
    logger.warn('GOOGLE_DRIVE_FOLDER_ID not set — skipping Drive upload.');
    return { uploaded: false, error: 'Drive folder ID not configured' };
  }

  if (!pdfPath || !fs.existsSync(pdfPath)) {
    logger.warn(`Drive upload skipped — PDF not found at: ${pdfPath}`);
    return { uploaded: false, error: 'PDF file not found' };
  }

  try {
    logger.info(`☁️ Uploading PDF to Google Drive: ${fileName}`);

    const auth = getAuthClient();
    const drive = google.drive({ version: 'v3', auth });

    // Upload file
    const response = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
        mimeType: 'application/pdf',
      },
      media: {
        mimeType: 'application/pdf',
        body: fs.createReadStream(pdfPath),
      },
      fields: 'id, name, webViewLink',
    });

    const fileId = response.data.id;
    const fileUrl = response.data.webViewLink;

    // Make the file publicly readable (anyone with link can view)
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    });

    logger.info(`✅ PDF uploaded to Drive: ${fileUrl}`);
    return { uploaded: true, fileId, fileUrl, uploadedAt: new Date() };

  } catch (error) {
    logger.error(`❌ Google Drive upload failed: ${error.message}`);
    return { uploaded: false, error: error.message };
  }
};

module.exports = { uploadToDrive };
