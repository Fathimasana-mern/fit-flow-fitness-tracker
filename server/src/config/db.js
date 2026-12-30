import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

const DEFAULT_DEV_DNS_SERVERS = ['8.8.8.8', '8.8.4.4'];

function configureDnsForSrv(uri) {
  if (!String(uri).startsWith('mongodb+srv://')) return;

  const customServers = String(process.env.DNS_SERVERS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const servers = customServers.length > 0 ? customServers : !env.isProduction ? DEFAULT_DEV_DNS_SERVERS : [];
  if (servers.length === 0) return;

  try {
    dns.setServers(servers);
  } catch (err) {
    console.warn('Could not configure custom DNS servers for MongoDB SRV lookup:', err.message);
  }
}

export async function connectDB(uri = env.mongodbUri) {
  configureDnsForSrv(uri);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
