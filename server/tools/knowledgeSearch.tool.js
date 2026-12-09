import { z } from 'zod';
import { retrieveRelevantChunks } from '../services/rag.service.js';

export const KnowledgeSearchParamsSchema = z.object({
  query: z.string().trim().min(2, 'La consulta debe tener al menos 2 caracteres').max(500),
  limit: z.number().int().min(1).max(8).default(5),
  category: z.string().trim().max(60).nullable().optional(),
});

/**
 * Herramienta 1 del sistema: Consulta de conocimiento turístico (RAG).
 * Cuenta con nombre, descripción, validación de parámetros, resultado verificable y manejo de errores.
 */
export const knowledgeSearchTool = {
  name: 'knowledge_search',
  description:
    'Busca información turística verificable en los documentos cargados (PDF, TXT, CSV) usando PostgreSQL FTS y trigramas.',
  parametersSchema: KnowledgeSearchParamsSchema,

  async execute(rawParams) {
    const params = KnowledgeSearchParamsSchema.parse(rawParams);
    const { results, warning } = await retrieveRelevantChunks({
      query: params.query,
      limit: params.limit,
      category: params.category ?? null,
    });

    return {
      tool: 'knowledge_search',
      query: params.query,
      totalFound: results.length,
      warning,
      fragments: results,
    };
  },
};
