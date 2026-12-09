import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Control de tasa serverless-safe respaldado en PostgreSQL (RateLimitBucket).
 * Evita depender de memoria local, que se pierde entre invocaciones de Vercel.
 */
export function rateLimit({ namespace, maxRequests = 30, windowMs = 60_000 }) {
  return asyncHandler(async (req, res, next) => {
    if (!prisma) return next();

    const actor = req.sessionKeyHash || req.ip || 'anonymous';
    const bucketKey = `${namespace}:${actor}`;
    const now = new Date();

    const existing = await prisma.rateLimitBucket.findUnique({ where: { bucketKey } });

    if (!existing || now.getTime() - existing.windowStart.getTime() >= windowMs) {
      await prisma.rateLimitBucket.upsert({
        where: { bucketKey },
        update: { count: 1, windowStart: now },
        create: { bucketKey, count: 1, windowStart: now },
      });
      return next();
    }

    if (existing.count >= maxRequests) {
      throw AppError.tooMany('Has superado el límite de solicitudes. Espera un minuto e inténtalo de nuevo.');
    }

    await prisma.rateLimitBucket.update({
      where: { bucketKey },
      data: { count: { increment: 1 } },
    });

    next();
  });
}
