import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable');
}

const isDev = process.env.NODE_ENV === 'development';

// Set mongoose debug mode only when explicitly debugging in dev
mongoose.set('debug', process.env.MONGOOSE_DEBUG === 'true' && isDev);

// Set up connection options
const options = {
  bufferCommands: false,
  autoIndex: isDev,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  family: 4,
  connectTimeoutMS: 30000,
  heartbeatFrequencyMS: 10000,
  retryWrites: true,
  retryReads: true,
  maxIdleTimeMS: 60000,
};

// Global connection cache
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

// Connection function with retry logic
export async function connectToDatabase() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (cached.promise) {
    try {
      cached.conn = await cached.promise;
      return cached.conn;
    } catch (error) {
      if (isDev) console.error('Previous connection attempt failed, retrying:', error.message);
      cached.promise = null;
    }
  }

  cached.promise = (async () => {
    try {
      if (mongoose.connection.readyState !== 0 && mongoose.connection.readyState !== 2) {
        await mongoose.connection.close();
      }

      const conn = await mongoose.connect(MONGODB_URI, options);

      if (!global.__sdMongooseListenersAttached) {
        global.__sdMongooseListenersAttached = true;
        mongoose.connection.on('error', (err) => {
          console.error('MongoDB connection error:', err?.message || err);
        });
        mongoose.connection.on('disconnected', () => {
          cached.conn = null;
          cached.promise = null;
        });
      }

      return conn;
    } catch (error) {
      console.error('MongoDB connection failed:', error.message);
      throw error;
    }
  })();

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}

// For backward compatibility
export default connectToDatabase;