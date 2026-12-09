import { config, integrationStatus } from '../config/env.js';

/**
 * GET /api/health
 * Informa si el servicio responde y qué integraciones están configuradas.
 * Solo devuelve booleanos: nunca valores de credenciales.
 */
export function getHealth(req, res) {
  res.json({
    status: 'ok',
    service: 'GoExplorerIA API',
    version: '0.1.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
    integrations: integrationStatus(),
  });
}
