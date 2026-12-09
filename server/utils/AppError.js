/**
 * Error de aplicación con código HTTP y código interno legible.
 * Los controladores y servicios lanzan AppError; el middleware
 * errorHandler lo traduce a una respuesta JSON uniforme.
 */
export class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', details } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(message, { status: 400, code: 'BAD_REQUEST', details });
  }
  static forbidden(message = 'Acceso no permitido') {
    return new AppError(message, { status: 403, code: 'FORBIDDEN' });
  }
  static notFound(message = 'Recurso no encontrado') {
    return new AppError(message, { status: 404, code: 'NOT_FOUND' });
  }
  static conflict(message, details) {
    return new AppError(message, { status: 409, code: 'CONFLICT', details });
  }
  static tooMany(message = 'Demasiadas solicitudes, intenta más tarde') {
    return new AppError(message, { status: 429, code: 'RATE_LIMITED' });
  }
  static upstream(message, details) {
    return new AppError(message, { status: 502, code: 'UPSTREAM_ERROR', details });
  }
  static unavailable(message, details) {
    return new AppError(message, { status: 503, code: 'SERVICE_UNAVAILABLE', details });
  }
}
