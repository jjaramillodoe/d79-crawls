import mongoose from 'mongoose';

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

declare global {
  // Named mongooseCache, not mongoose: a global called `mongoose` shadows the
  // import inside its own type, which broke the types below.
  var mongooseCache: MongooseCache | undefined;
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI environment variable is not set');
  // Don't throw during module load, check at runtime
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
  }

  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    // Cluster0 is shared by several D79 apps, each running many serverless
    // instances. The driver's default pool (up to 100 connections per
    // instance) lets a few busy apps exhaust the cluster's connection limit.
    const opts = {
      bufferCommands: false,
      // Shows up in Atlas and $currentOp, so this app's connections are identifiable.
      appName: 'd79-session-registration',
      // A serverless instance handles one request at a time, so a small pool is plenty.
      maxPoolSize: 5,
      // Close connections that sit idle, so frozen instances don't hold them.
      maxIdleTimeMS: 60_000,
    };

    cached!.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}

export default connectDB;

