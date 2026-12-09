import { z } from 'zod';

export const UploadDocumentBodySchema = z.object({
  category: z.string().trim().max(60).optional(),
});

export const SearchDocumentsBodySchema = z.object({
  query: z.string().trim().min(2, 'Escribe al menos 2 caracteres para buscar').max(500),
  limit: z.coerce.number().int().min(1).max(8).default(5),
  category: z.string().trim().max(60).optional(),
});

export const DocumentIdParamSchema = z.object({
  id: z.string().uuid('Identificador de documento inválido'),
});
