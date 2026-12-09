import { z } from 'zod';

/**
 * Configuración centralizada y validada del servidor.
 * Las credenciales SOLO se leen aquí y nunca se envían al cliente.
 * En Vercel las variables se inyectan desde el panel del proyecto;
 * en local se cargan desde .env (ver server/dev.js).
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  SESSION_SECRET: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  ORS_API_KEY: z.string().optional().default(''),
  NOMINATIM_USER_AGENT: z.string().default('GoExplorerIA/0.1 (proyecto academico)'),
  DATABASE_URL: z.string().optional().default(''),
  DIRECT_URL: z.string().optional().default(''),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  // Error de configuración: se informa sin imprimir valores secretos.
  console.error('[config] Variables de entorno inválidas:', parsed.error.flatten().fieldErrors);
  throw new Error('Configuración de entorno inválida');
}

const env = parsed.data;

export const config = {
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
  port: env.PORT,
  allowedOrigins: env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
  sessionSecret: env.SESSION_SECRET,
  gemini: { apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL },
  ors: { apiKey: env.ORS_API_KEY },
  nominatim: { userAgent: env.NOMINATIM_USER_AGENT },
  db: { url: env.DATABASE_URL, directUrl: env.DIRECT_URL },
};

/** Estado de integraciones sin exponer valores (solo booleanos). */
export function integrationStatus() {
  return {
    gemini: Boolean(config.gemini.apiKey),
    openRouteService: Boolean(config.ors.apiKey),
    database: Boolean(config.db.url),
  };
}
