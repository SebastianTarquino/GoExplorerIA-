import { Router } from 'express';
import healthRoutes from './health.routes.js';
import casesRoutes from './cases.routes.js';
import documentsRoutes from './documents.routes.js';

/**
 * Router raíz de la API. Cada módulo funcional se monta aquí
 * a medida que se implementa (cases, chat, documents, geo, itineraries).
 */
const router = Router();

router.use('/health', healthRoutes);
router.use('/cases', casesRoutes);
router.use('/documents', documentsRoutes);

export default router;
