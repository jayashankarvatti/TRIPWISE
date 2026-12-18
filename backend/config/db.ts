import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;
let connectionMode: 'external' | 'embedded' | 'disconnected' = 'disconnected';

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 8000,
    });
    connectionMode = 'external';
    return;
  }

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'tripwise',
    },
  });

  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  connectionMode = 'embedded';
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionMode = 'disconnected';
}

export function getDatabaseStatus() {
  return {
    connected: mongoose.connection.readyState === 1,
    mode: connectionMode,
    dbName: mongoose.connection.name || 'tripwise',
  };
}
