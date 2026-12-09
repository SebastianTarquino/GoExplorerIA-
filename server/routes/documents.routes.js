import { Router } from 'express';
import { requireSession } from '../middleware/session.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { requiredDocumentUpload } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listDocuments,
  uploadDocument,
  searchDocuments,
  removeDocument,
} from '../controllers/documents.controller.js';

const router = Router();

router.use(requireSession);

router.get('/', asyncHandler(listDocuments));
router.post(
  '/',
  rateLimit({ namespace: 'documents:upload', maxRequests: 10, windowMs: 60_000 }),
  requiredDocumentUpload,
  asyncHandler(uploadDocument),
);
router.post(
  '/search',
  rateLimit({ namespace: 'documents:search', maxRequests: 30, windowMs: 60_000 }),
  asyncHandler(searchDocuments),
);
router.delete('/:id', asyncHandler(removeDocument));

export default router;
