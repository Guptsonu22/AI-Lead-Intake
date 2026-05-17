/**
 * server.js
 * Entry point for the AI Lead Intake & Personalized Audit Automation System.
 * Sets up Express server, middleware, routes, and database connection.
 */

// ── Show crash errors BEFORE nodemon swallows them ──────────
process.on('uncaughtException', (err) => {
  console.error('\n💥 UNCAUGHT EXCEPTION:', err.message);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('\n💥 UNHANDLED REJECTION:', err?.message || err);
  console.error(err?.stack || '');
  process.exit(1);
});

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/database');
const logger = require('./utils/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const leadRoutes = require('./routes/leadRoutes');

const app = express();
app.set('trust proxy', 1); // Trust first proxy (fixes rate-limit X-Forwarded-For warning)
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────────────────────
// 1. Connect to MongoDB
// ─────────────────────────────────────────────────────────────
connectDB();

// ─────────────────────────────────────────────────────────────
// 2. Ensure PDF output directory exists
// ─────────────────────────────────────────────────────────────
const pdfDir = process.env.PDF_OUTPUT_DIR || './generated_pdfs';
if (!fs.existsSync(pdfDir)) {
  fs.mkdirSync(pdfDir, { recursive: true });
  logger.info(`Created PDF output directory: ${pdfDir}`);
}

// ─────────────────────────────────────────────────────────────
// 3. Security & General Middleware
// ─────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // Disabled for API server
}));

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging (dev format in development, combined in production)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ─────────────────────────────────────────────────────────────
// 4. Rate Limiting (prevent abuse)
// ─────────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,                   // max 50 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
});

app.use('/api/', apiLimiter);

// ─────────────────────────────────────────────────────────────
// 5. Serve generated PDFs statically (for download links)
// ─────────────────────────────────────────────────────────────
app.use('/pdfs', express.static(path.resolve(pdfDir)));

// ─────────────────────────────────────────────────────────────
// 6. API Routes
// ─────────────────────────────────────────────────────────────
app.use('/api/leads', leadRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI Lead Intake API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ─────────────────────────────────────────────────────────────
// 7. Error Handling Middleware (must be last)
// ─────────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ─────────────────────────────────────────────────────────────
// 8. Start Server
// ─────────────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed.');
    process.exit(0);
  });
});

module.exports = app;
