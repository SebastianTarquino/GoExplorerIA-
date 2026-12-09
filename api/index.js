/**
 * Único punto de entrada serverless en Vercel.
 * vercel.json reescribe /api/* hacia esta función y Express
 * resuelve la ruta. La lógica vive en /server para que Vercel
 * no publique cada módulo interno como un endpoint independiente.
 */
import app from '../server/app.js';

export default app;
