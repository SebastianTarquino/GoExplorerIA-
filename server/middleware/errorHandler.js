import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

/** 404 para rutas /api inexistentes. */
export function notFound(req, res, next) {
  next(AppError.notFound(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

/**
 * Manejo centralizado de errores. Respuesta uniforme:
 * { error: { code, message, details? } }
 * Nunca se devuelven stack traces ni secretos en producción.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let body = { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' };

  if (err instanceof AppError) {
    status = err.status;
    body = { code: err.code, message: err.message, details: err.details };
  } else if (err instanceof ZodError) {
    status = 400;
    body = {
      code: 'VALIDATION_ERROR',
      message: 'Datos de entrada inválidos',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    body = { code: 'PAYLOAD_TOO_LARGE', message: 'La solicitud supera el tamaño permitido' };
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    body = { code: 'INVALID_JSON', message: 'El cuerpo de la solicitud no es JSON válido' };
  }

  if (status >= 500) {
    console.error('[error]', req.method, req.originalUrl, err?.message);
    if (!config.isProd && err?.stack) console.error(err.stack);
  }

  res.status(status).json({ error: body });
}
