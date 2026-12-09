import { config, integrationStatus } from '../config/env.js';
import { checkDatabaseConnection } from '../lib/prisma.js';

/**
 * GET /api/health
 * Informa si el servicio responde y qué integraciones están configuradas.
 * Si DATABASE_URL existe, ejecuta SELECT 1 para verificar conexión real.
 */
export async function getHealth(req, res) {
  const dbCheck = await checkDatabaseConnection();
  const base = integrationStatus();

  res.json({
    status: 'ok',
    service: 'GoExplorerIA API',
    version: '0.1.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
    integrations: {
      ...base,
      databaseConnected: dbCheck.connected,
    },
  });
}
