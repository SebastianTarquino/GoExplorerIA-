import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { confirmItinerary } from '../controllers/itineraries.controller.js';

const router = Router();

router.use(requireSession);
router.post('/:id/confirm', asyncHandler(confirmItinerary));

export default router;
