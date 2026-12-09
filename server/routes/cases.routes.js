import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { optionalImageUpload } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createCase,
  analyzeCase,
  listCases,
  getCase,
  removeCase,
} from '../controllers/cases.controller.js';

const router = Router();

router.use(requireSession);

router.get('/', asyncHandler(listCases));
router.post(
  '/',
  rateLimit({ namespace: 'cases:create', maxRequests: 15, windowMs: 60_000 }),
  optionalImageUpload,
  asyncHandler(createCase),
);
router.post(
  '/:id/analyze',
  rateLimit({ namespace: 'cases:analyze', maxRequests: 15, windowMs: 60_000 }),
  asyncHandler(analyzeCase),
);
router.get('/:id', asyncHandler(getCase));
router.delete('/:id', asyncHandler(removeCase));

export default router;
