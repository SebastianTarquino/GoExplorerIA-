import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { postChatMessage } from '../controllers/chat.controller.js';

const router = Router();

router.use(requireSession);

router.post(
  '/:caseId',
  rateLimit({ namespace: 'chat:message', maxRequests: 25, windowMs: 60_000 }),
  asyncHandler(postChatMessage),
);

export default router;
