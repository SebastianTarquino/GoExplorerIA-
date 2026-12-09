import { PrismaClient } from '@prisma/client';
import { config } from '../config/env.js';

const globalForPrisma = globalThis;

/**
 * Instancia única de PrismaClient reutilizada entre invocaciones en frío/caliente
 * de funciones serverless y recargas de Vite/Node en desarrollo.
 */
export const prisma = config.db.url
  ? (globalForPrisma.__prisma ??
    new PrismaClient({
      log: config.isProd ? ['error'] : ['warn', 'error'],
    }))
  : null;

if (!config.isProd && prisma) {
  globalForPrisma.__prisma = prisma;
}

/** Verifica conectividad real con PostgreSQL (SELECT 1). */
export async function checkDatabaseConnection() {
  if (!prisma) return { configured: false, connected: false };
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { configured: true, connected: true };
  } catch (err) {
    return { configured: true, connected: false, error: err.message };
  }
}
