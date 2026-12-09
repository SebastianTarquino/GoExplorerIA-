import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import apiRouter from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

/**
 * Crea la aplicación Express SIN llamar a listen().
 * - En Vercel: api/index.js exporta esta app como función serverless.
 * - En local: server/dev.js la levanta en un puerto.
 * No se guarda estado en memoria entre solicitudes.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Vercel actúa como proxy (IP real en X-Forwarded-For)

  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null,
  ].filter(Boolean);
  const allowedSet = new Set([...config.allowedOrigins, ...vercelOrigins]);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Peticiones same-origin o herramientas sin Origin (curl, tests)
        if (!origin || allowedSet.has(origin)) return cb(null, true);
        return cb(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-Session-Id'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRouter);
  app.use('/api', notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
