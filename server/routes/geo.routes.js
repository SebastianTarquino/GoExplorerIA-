import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { queryGeo } from '../controllers/geo.controller.js';

const router = Router();

router.use(requireSession);

router.post(
  '/query',
  rateLimit({ namespace: 'geo:query', maxRequests: 30, windowMs: 60_000 }),
  asyncHandler(queryGeo),
);

export default router;
