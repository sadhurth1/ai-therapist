import mongoose from 'mongoose';
import { logger } from './logger';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const MONGO_URL = process.env.MONGO_URL || '';
export const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URL);
    logger.info('Connected to MongoDB atlas!!');
  } catch (error) {
    logger.error('MongoDB connection error: ', error);
    process.exit(1);
  }
};
