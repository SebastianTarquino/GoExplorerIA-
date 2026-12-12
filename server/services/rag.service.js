import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { extractTextFromDocument } from '../utils/textExtract.js';
import { chunkText } from '../utils/chunker.js';

/**
 * Procesa e indexa un documento (PDF, TXT o CSV) en PostgreSQL.
 * Compatible con el sistema de archivos efímero de Vercel: no guarda nada en disco.
 */
export async function ingestDocument({
  filename,
  mimeType,
  buffer,
  category = null,
  uploadedById = null,
}) {
  if (!prisma) {
    throw AppError.unavailable('Base de datos no configurada');
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  const existing = await prisma.document.findUnique({
    where: { sha256 },
    include: { _count: { select: { chunks: true } } },
  });
  if (existing && existing.status === 'READY' && existing._count.chunks > 0) {
    return { document: existing, duplicated: true };
  }

  const text = await extractTextFromDocument({ buffer, filename, mimeType });
  const chunks = chunkText(text, { chunkSize: 900, overlap: 150 });

  if (chunks.length === 0) {
    throw AppError.badRequest('No se pudieron generar fragmentos del documento.');
  }

  const document = await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.documentChunk.deleteMany({ where: { documentId: existing.id } });
      await tx.document.delete({ where: { id: existing.id } });
    }

    const created = await tx.document.create({
      data: {
        uploadedById,
        filename,
        mimeType: mimeType || 'text/plain',
        sizeBytes: buffer.length,
        sha256,
        storagePath: 'postgresql:chunks',
        category,
        status: 'READY',
        chunkCount: chunks.length,
      },
    });

    await tx.documentChunk.createMany({
      data: chunks.map((content, idx) => ({
        documentId: created.id,
        chunkIndex: idx,
        content,
        tokenCount: Math.ceil(content.split(/\s+/).length * 1.3),
        metadata: { filename, category },
      })),
    });

    return created;
  });

  return { document, duplicated: false };
}

/**
 * Recupera los k fragmentos más relevantes usando búsqueda de texto completo
 * en español (tsvector + ts_rank_cd) combinada con similitud por trigramas (pg_trgm).
 */
export async function retrieveRelevantChunks({ query, limit = 5, category = null }) {
  if (!prisma) {
    throw AppError.unavailable('Base de datos no configurada');
  }

  const cleanQuery = (query || '').trim();
  if (cleanQuery.length < 2) {
    return { results: [], warning: 'La consulta es demasiado corta para buscar en documentos.' };
  }

  const totalReady = await prisma.document.count({ where: { status: 'READY' } });
  if (totalReady === 0) {
    return { results: [], warning: 'No hay documentos indexados todavía en la base de conocimiento.' };
  }

  // Construimos términos OR para ampliar recall cuando la consulta tiene varias palabras
  const terms = cleanQuery
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 10);

  const orTsQuery = terms.length > 0 ? terms.join(' OR ') : cleanQuery;

  const rows = await prisma.$queryRaw`
    SELECT
      dc.id AS "chunkId",
      dc."documentId" AS "documentId",
      d.filename AS "documentName",
      d.category AS "category",
      dc."chunkIndex" AS "chunkIndex",
      dc.content AS "content",
      (
        COALESCE(ts_rank_cd(dc.tsv, websearch_to_tsquery('spanish', ${orTsQuery})), 0) * 2.0
        + COALESCE(similarity(dc.content, ${cleanQuery}), 0)
      )::float AS "score"
    FROM document_chunks dc
    INNER JOIN documents d ON d.id = dc."documentId"
    WHERE d.status = 'READY'
      AND (${category}::text IS NULL OR d.category = ${category})
      AND (
        dc.tsv @@ websearch_to_tsquery('spanish', ${orTsQuery})
        OR similarity(dc.content, ${cleanQuery}) > 0.06
        OR dc.content ILIKE ${'%' + (terms[0] || cleanQuery) + '%'}
      )
    ORDER BY "score" DESC
    LIMIT ${limit}
  `;

  return {
    results: rows.map((r) => ({
      chunkId: r.chunkId,
      documentId: r.documentId,
      documentName: r.documentName,
      category: r.category,
      chunkIndex: r.chunkIndex,
      score: Number(Number(r.score || 0).toFixed(4)),
      content: r.content,
    })),
    warning: rows.length === 0 ? 'No se encontraron fragmentos coincidentes en los documentos.' : null,
  };
}

export async function listIndexedDocuments() {
  return prisma.document.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      filename: true,
      mimeType: true,
      sizeBytes: true,
      category: true,
      status: true,
      chunkCount: true,
      uploadedById: true,
      createdAt: true,
    },
  });
}

export async function deleteIndexedDocument({ documentId, userId }) {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: { id: true, uploadedById: true },
  });
  if (!doc) {
    throw AppError.notFound('Documento no encontrado');
  }
  if (!doc.uploadedById || doc.uploadedById !== userId) {
    throw AppError.forbidden('Solo puedes eliminar documentos cargados por tu sesión');
  }
  await prisma.document.delete({ where: { id: documentId } });
  return { deleted: true, id: documentId };
}
