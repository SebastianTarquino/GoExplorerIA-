import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (límite Vercel body = 4.5 MB)
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(AppError.badRequest('Formato de imagen no permitido. Usa JPG, PNG o WebP.'));
    }
    cb(null, true);
  },
});

/**
 * Verifica los magic bytes reales del buffer para evitar archivos renombrados.
 */
export function hasValidImageMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/**
 * Middleware para imagen opcional en el campo "image".
 * Traduce errores de Multer a AppError uniforme.
 */
export function optionalImageUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(AppError.badRequest('La imagen supera el límite máximo de 4 MB.'));
      }
      return next(err);
    }

    if (req.file && !hasValidImageMagicBytes(req.file.buffer, req.file.mimetype)) {
      return next(AppError.badRequest('El archivo adjunto no corresponde a una imagen válida (JPG, PNG o WebP).'));
    }

    next();
  });
}

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
]);
const ALLOWED_DOC_EXTS = new Set(['.pdf', '.txt', '.csv']);

const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter(req, file, cb) {
    const ext = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_DOC_EXTS.has(ext)) {
      return cb(AppError.badRequest('Extensión no permitida. Solo se aceptan PDF, TXT o CSV.'));
    }
    if (file.mimetype && !ALLOWED_DOC_MIMES.has(file.mimetype) && file.mimetype !== 'application/octet-stream') {
      return cb(AppError.badRequest(`Tipo MIME no permitido: ${file.mimetype}`));
    }
    cb(null, true);
  },
});

export function requiredDocumentUpload(req, res, next) {
  docUpload.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(AppError.badRequest('El documento supera el límite máximo de 4 MB.'));
      }
      return next(err);
    }
    if (!req.file) {
      return next(AppError.badRequest('Debes adjuntar un archivo PDF, TXT o CSV en el campo "file".'));
    }
    next();
  });
}
