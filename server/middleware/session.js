import crypto from 'node:crypto';
import { z } from 'zod';
import { config } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const UuidSchema = z.string().uuid('X-Session-Id debe ser un UUID válido');

export function hashSessionId(rawSessionId) {
  const secret = config.sessionSecret || 'dev-only-fallback-secret';
  return crypto.createHmac('sha256', secret).update(rawSessionId).digest('hex');
}

/**
 * Identifica la sesión anónima mediante la cabecera X-Session-Id.
 * Almacena únicamente un hash HMAC en PostgreSQL (sin datos personales).
 */
export const requireSession = asyncHandler(async (req, res, next) => {
  if (!prisma) {
    throw AppError.unavailable('La base de datos PostgreSQL no está configurada');
  }

  const rawId = req.get('X-Session-Id');
  if (!rawId) {
    throw AppError.badRequest('Falta la cabecera obligatoria X-Session-Id');
  }

  const parsed = UuidSchema.safeParse(rawId.trim());
  if (!parsed.success) {
    throw AppError.badRequest('X-Session-Id inválido; debe ser un UUID v4');
  }

  const sessionKeyHash = hashSessionId(parsed.data);
  const user = await prisma.user.upsert({
    where: { sessionKeyHash },
    update: {},
    create: { sessionKeyHash },
  });

  req.user = user;
  req.sessionKeyHash = sessionKeyHash;
  next();
});
