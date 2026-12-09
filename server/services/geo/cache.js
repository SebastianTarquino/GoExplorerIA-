import crypto from 'node:crypto';
import { prisma } from '../../lib/prisma.js';

export function makeGeoCacheKey(provider, action, params) {
  const raw = JSON.stringify({ provider, action, params });
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function getGeoCache(cacheKey) {
  if (!prisma) return null;
  try {
    const entry = await prisma.geoCache.findUnique({ where: { cacheKey } });
    if (!entry) return null;
    if (entry.expiresAt.getTime() <= Date.now()) return null;
    return entry.payload;
  } catch {
    return null;
  }
}

export async function setGeoCache(cacheKey, provider, payload, ttlMs = 7 * 24 * 60 * 60 * 1000) {
  if (!prisma) return;
  try {
    const expiresAt = new Date(Date.now() + ttlMs);
    await prisma.geoCache.upsert({
      where: { cacheKey },
      update: { payload, expiresAt, provider },
      create: { cacheKey, provider, payload, expiresAt },
    });
  } catch {
    // La caché es una optimización; no debe romper la respuesta geográfica
  }
}
