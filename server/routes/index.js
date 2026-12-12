import { Router } from 'express';
import healthRoutes from './health.routes.js';
import casesRoutes from './cases.routes.js';
import documentsRoutes from './documents.routes.js';
import geoRoutes from './geo.routes.js';
import itinerariesRoutes from './itineraries.routes.js';
import chatRoutes from './chat.routes.js';
import docsRoutes from './docs.routes.js';

/**
 * Router raíz de la API. Cada módulo funcional se monta aquí
 * a medida que se implementa (cases, chat, documents, geo, itineraries, docs).
 */
const router = Router();

router.use('/health', healthRoutes);
router.use('/cases', casesRoutes);
router.use('/documents', documentsRoutes);
router.use('/geo', geoRoutes);
router.use('/itineraries', itinerariesRoutes);
router.use('/chat', chatRoutes);
router.use('/docs', docsRoutes);

export default router;
