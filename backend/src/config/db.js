import mongoose from "mongoose";
import { env } from "cloudflare:workers";

// Cache for Mongoose connections (per Worker instance)
const connectionCache = new Map();

export async function getMongooseConnection() {
  const uri = env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI secret not set");
  }

  // Check if we have a cached connection that's still alive
  const cached = connectionCache.get(uri);
  if (cached && cached.readyState === 1) {
    try {
      // Quick ping to verify
      await cached.db.admin().ping();
      return cached;
    } catch {
      // Connection dead, remove from cache
      connectionCache.delete(uri);
    }
  }

  // Create new connection
  const conn = await mongoose.createConnection(uri, {
    maxPoolSize: 10,
    minPoolSize: 2,
    maxIdleTimeMS: 30000,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    bufferCommands: false, // Fail fast if not connected
  }).asPromise();

  console.log(`Mongoose Connected: ${conn.host}`);
  connectionCache.set(uri, conn);
  return conn;
}

// Helper to get a model with a fresh connection
export function getModel(name, schema) {
  return async function getModelInstance() {
    const conn = await getMongooseConnection();
    return conn.model(name, schema);
  };
}

// For backward compatibility - creates connection on first use
let connectPromise = null;

export async function connectDB() {
  if (!connectPromise) {
    connectPromise = (async () => {
      await getMongooseConnection();
    })();
  }
  return connectPromise;
}

export async function closeConnection() {
  for (const [uri, conn] of connectionCache) {
    await conn.close();
  }
  connectionCache.clear();
  connectPromise = null;
}