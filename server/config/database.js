/**
 * config/database.js
 * MongoDB connection using Mongoose with retry logic and detailed debugging.
 */

const mongoose = require('mongoose');
const logger = require('../utils/logger');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

/**
 * Connect to MongoDB Atlas
 */
const connectDB = async (retries = MAX_RETRIES) => {

  const mongoURI = process.env.MONGODB_URI;

  // Check if Mongo URI exists
  if (!mongoURI) {
    console.log("❌ MONGODB_URI is missing in .env file");
    logger.error('MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {

    console.log("🔄 Connecting to MongoDB...");

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);

    logger.info(`✅ MongoDB connected: ${conn.connection.host}`);

    // MongoDB Event Listeners

    mongoose.connection.on('connected', () => {
      console.log('🟢 Mongoose connected');
    });

    mongoose.connection.on('error', (err) => {
      console.log('🔴 MongoDB Connection Error:', err.message);
      logger.error(`MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('🟡 MongoDB disconnected');
      logger.warn('MongoDB disconnected.');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🟢 MongoDB reconnected');
      logger.info('MongoDB reconnected.');
    });

  } catch (error) {

    // FULL DEBUG ERROR
    console.log('\n========== MONGODB CONNECTION ERROR ==========');
    console.log(error);
    console.log('==============================================\n');

    logger.error(`MongoDB connection failed: ${error.message}`);

    if (retries > 0) {

      console.log(`🔁 Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000} seconds...`);
      console.log(`📌 Retries left: ${retries}`);

      logger.info(
        `Retrying in ${RETRY_DELAY_MS / 1000}s... (${retries} retries left)`
      );

      await new Promise((res) => setTimeout(res, RETRY_DELAY_MS));

      return connectDB(retries - 1);

    } else {

      console.log("❌ Max MongoDB retries reached.");
      console.log("❌ Server shutting down.");

      logger.error('Max MongoDB connection retries reached. Exiting...');

      process.exit(1);
    }
  }
};

module.exports = connectDB;