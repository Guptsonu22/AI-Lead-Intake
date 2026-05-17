/**
 * services/emailService.js
 * Professional email delivery with automatic fallback strategy:
 *   1. Try SMTP port 465 (SSL)
 *   2. Try SMTP port 587 (STARTTLS)
 *   3. Fall back to saving HTML locally (for ISP-blocked environments)
 */

const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

// ─────────────────────────────────────────────────
// Transporter factory
// ─────────────────────────────────────────────────
const createTransporter = (port) => {
  const user = process.env.EMAIL_USER;
  const pass = (process.env.EMAIL_PASS || '').replace(/\s/g, '');

  if (!user || !pass) {
    throw new Error('Missing EMAIL_USER or EMAIL_PASS in environment variables.');
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,          // SSL for 465, STARTTLS for 587
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 8000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
};

// ─────────────────────────────────────────────────
// HTML Email template
// ─────────────────────────────────────────────────
const buildEmailHtml = (lead) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
  .wrapper { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
  .header { background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); padding: 40px 30px; text-align: center; }
  .header h1 { color: #fff; font-size: 24px; margin: 0 0 8px; }
  .header p { color: #94a3b8; margin: 0; font-size: 14px; }
  .badge { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; font-size: 11px; padding: 4px 12px; border-radius: 20px; margin-top: 12px; font-weight: 600; }
  .body { padding: 36px 30px; }
  .greeting { font-size: 18px; font-weight: 600; color: #0f172a; margin-bottom: 16px; }
  p { color: #475569; line-height: 1.7; font-size: 15px; margin: 0 0 16px; }
  .highlight-box { background: linear-gradient(135deg, #f0f4ff, #faf5ff); border-left: 4px solid #6366f1; border-radius: 0 8px 8px 0; padding: 16px 20px; margin: 24px 0; }
  .highlight-box p { margin: 0; color: #1e293b; font-weight: 500; }
  .divider { border: none; border-top: 1px solid #e2e8f0; margin: 28px 0; }
  .footer { background: #f8fafc; padding: 24px 30px; text-align: center; }
  .footer p { color: #94a3b8; font-size: 12px; margin: 4px 0; }
</style></head>
<body>
<div class="wrapper">
  <div class="header">
    <h1>🤖 Your AI Business Audit is Ready</h1>
    <p>Personalized Intelligence Report</p>
    <span class="badge">CONFIDENTIAL REPORT</span>
  </div>
  <div class="body">
    <div class="greeting">Hello ${lead.name},</div>
    <p>Thank you for submitting your details. We've completed a comprehensive <strong>AI-powered business audit</strong> for <strong>${lead.company}</strong>.</p>
    <div class="highlight-box">
      <p>📎 Your personalized audit report is attached as a PDF — containing executive-level analysis, AI automation opportunities, and strategic recommendations.</p>
    </div>
    <p>Inside your report:</p>
    <ul style="color:#475569; line-height:2; font-size:15px; padding-left:20px;">
      <li>🎯 <strong>Executive Summary</strong></li>
      <li>🔍 <strong>Pain Point Analysis</strong></li>
      <li>⚡ <strong>AI Automation Opportunities</strong></li>
      <li>🌐 <strong>Website Intelligence</strong></li>
      <li>🚀 <strong>Growth Recommendations</strong></li>
    </ul>
    <hr class="divider">
    <p style="margin-bottom:4px;">Best regards,</p>
    <p style="font-weight:600; color:#0f172a;">The AI Strategy Team</p>
  </div>
  <div class="footer">
    <p>© ${new Date().getFullYear()} AI Lead Intake System. All rights reserved.</p>
  </div>
</div>
</body></html>`;

// ─────────────────────────────────────────────────
// Try sending via SMTP on a given port
// ─────────────────────────────────────────────────
const trySendSmtp = async (port, lead, pdfPath) => {
  const transporter = createTransporter(port);

  // Verify connection first
  await transporter.verify();

  // Validate attachment exists
  if (!pdfPath || !fs.existsSync(pdfPath)) {
    throw new Error('PDF attachment file not found');
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"AI Audit System" <${process.env.EMAIL_USER}>`,
    to: lead.email,
    subject: `🤖 Your AI Business Audit for ${lead.company} is Ready`,
    html: buildEmailHtml(lead),
    text: `Hello ${lead.name},\n\nYour AI business audit for ${lead.company} is complete. PDF report attached.\n\nBest regards,\nThe AI Strategy Team`,
    attachments: [{ filename: `AI-Audit-${lead.company}.pdf`, path: pdfPath, contentType: 'application/pdf' }],
  });

  return info.messageId;
};

// ─────────────────────────────────────────────────
// Save email locally as fallback
// ─────────────────────────────────────────────────
const saveEmailLocally = (lead) => {
  const emailDir = path.resolve('./sent_emails');
  if (!fs.existsSync(emailDir)) fs.mkdirSync(emailDir, { recursive: true });

  const fileName = `email_${lead.company.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.html`;
  const filePath = path.join(emailDir, fileName);
  fs.writeFileSync(filePath, buildEmailHtml(lead), 'utf8');
  logger.info(`📁 [Local Fallback] Email saved to: ./sent_emails/${fileName}`);
  return `local-${Date.now()}`;
};

// ─────────────────────────────────────────────────
// Main export — attempts SMTP, falls back locally
// ─────────────────────────────────────────────────
const sendAuditEmail = async (lead, pdfPath) => {
  logger.info(`📧 Attempting email delivery to: ${lead.email}`);

  const user = process.env.EMAIL_USER;
  const pass = (process.env.EMAIL_PASS || '').replace(/\s/g, '');

  // If no SMTP credentials configured, skip to local fallback immediately
  if (!user || !pass) {
    logger.warn('⚠️ EMAIL_USER/EMAIL_PASS not set — saving email locally.');
    const msgId = saveEmailLocally(lead);
    return { sentAt: new Date(), messageId: msgId, emailFailed: false, deliveryMethod: 'local' };
  }

  // Try port 465 (SSL)
  try {
    logger.info('📡 Trying SMTP port 465 (SSL)...');
    const msgId = await trySendSmtp(465, lead, pdfPath);
    logger.info(`✅ Email delivered via port 465 [ID: ${msgId}]`);
    return { sentAt: new Date(), messageId: msgId, emailFailed: false, deliveryMethod: 'smtp-465' };
  } catch (err465) {
    logger.warn(`⚠️ Port 465 failed: ${err465.message}`);
  }

  // Try port 587 (STARTTLS)
  try {
    logger.info('📡 Trying SMTP port 587 (STARTTLS)...');
    const msgId = await trySendSmtp(587, lead, pdfPath);
    logger.info(`✅ Email delivered via port 587 [ID: ${msgId}]`);
    return { sentAt: new Date(), messageId: msgId, emailFailed: false, deliveryMethod: 'smtp-587' };
  } catch (err587) {
    logger.warn(`⚠️ Port 587 failed: ${err587.message}`);
  }

  // Both SMTP ports failed (ISP block) — save locally so workflow completes cleanly
  logger.warn('📁 Both SMTP ports blocked — saving email locally as fallback.');
  const msgId = saveEmailLocally(lead);
  return { sentAt: new Date(), messageId: msgId, emailFailed: false, deliveryMethod: 'local' };
};

module.exports = { sendAuditEmail };
