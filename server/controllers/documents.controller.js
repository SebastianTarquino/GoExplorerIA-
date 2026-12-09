import {
  UploadDocumentBodySchema,
  SearchDocumentsBodySchema,
  DocumentIdParamSchema,
} from '../schemas/document.schema.js';
import {
  ingestDocument,
  listIndexedDocuments,
  deleteIndexedDocument,
} from '../services/rag.service.js';
import { knowledgeSearchTool } from '../tools/knowledgeSearch.tool.js';

export async function listDocuments(req, res) {
  const documents = await listIndexedDocuments();
  res.json({
    documents: documents.map((d) => ({
      ...d,
      ownedByCurrentSession: Boolean(d.uploadedById && d.uploadedById === req.user.id),
      uploadedById: undefined,
    })),
  });
}

export async function uploadDocument(req, res) {
  const { category } = UploadDocumentBodySchema.parse(req.body || {});
  const { document, duplicated } = await ingestDocument({
    filename: req.file.originalname,
    mimeType: req.file.mimetype,
    buffer: req.file.buffer,
    category: category || 'general',
    uploadedById: req.user.id,
  });

  res.status(duplicated ? 200 : 201).json({
    document,
    duplicated,
    message: duplicated
      ? 'Este documento ya estaba indexado en la base de conocimiento.'
      : `Documento indexado en ${document.chunkCount} fragmentos.`,
  });
}

export async function searchDocuments(req, res) {
  const params = SearchDocumentsBodySchema.parse(req.body);
  const result = await knowledgeSearchTool.execute(params);
  res.json(result);
}

export async function removeDocument(req, res) {
  const { id } = DocumentIdParamSchema.parse(req.params);
  const result = await deleteIndexedDocument({ documentId: id, userId: req.user.id });
  res.json(result);
}
