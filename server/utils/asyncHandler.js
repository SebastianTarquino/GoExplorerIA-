/**
 * Envuelve controladores async para que los errores lleguen
 * al middleware central (Express 4 no captura promesas rechazadas).
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
