
import mongoose from 'mongoose';
import { config } from './app.config';

const connectDatabase = async () => {
  try {
    console.log('Connecting to MongoDB...');

    if (!config.MONGO_URI) {
      throw new Error('MONGO_URI is missing from environment configuration');
    }

    await mongoose.connect(config.MONGO_URI);

    console.log('Connected to MongoDB successfully!');
  } catch (error: any) {
    console.error('MongoDB connection failed!');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);

    process.exit(1);
  }
};

export default connectDatabase;
