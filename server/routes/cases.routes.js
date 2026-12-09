import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { optionalImageUpload } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createCase, listCases, getCase, removeCase } from '../controllers/cases.controller.js';

const router = Router();

router.use(requireSession);

router.get('/', asyncHandler(listCases));
router.post(
  '/',
  rateLimit({ namespace: 'cases:create', maxRequests: 15, windowMs: 60_000 }),
  optionalImageUpload,
  asyncHandler(createCase),
);
router.get('/:id', asyncHandler(getCase));
router.delete('/:id', asyncHandler(removeCase));

export default router;
