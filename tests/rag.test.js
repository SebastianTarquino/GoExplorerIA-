import crypto from 'node:crypto';
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { chunkText } from '../server/utils/chunker.js';

const sessionA = crypto.randomUUID();
const sessionB = crypto.randomUUID();
const uploadedDocIds = [];

describe('RAG y documentos (/api/documents)', () => {
  afterAll(async () => {
    for (const id of uploadedDocIds) {
      await request(app).delete(`/api/documents/${id}`).set('X-Session-Id', sessionA);
    }
  });

  it('chunkText divide textos largos con solapamiento', () => {
    const sample = Array.from({ length: 20 }, (_, i) => `Párrafo ${i + 1} sobre turismo en Colombia.`).join('\n\n');
    const chunks = chunkText(sample, { chunkSize: 220, overlap: 40 });
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((c) => c.length <= 220)).toBe(true);
  });

  it('recupera fragmentos del corpus base mediante knowledge_search en PostgreSQL', async () => {
    const res = await request(app)
      .post('/api/documents/search')
      .set('X-Session-Id', sessionA)
      .send({ query: 'Villa de Leyva Pozos Azules presupuesto', limit: 3 });

    expect(res.status).toBe(200);
    expect(res.body.tool).toBe('knowledge_search');
    expect(res.body.totalFound).toBeGreaterThan(0);
    expect(res.body.fragments.some((f) => f.documentName.includes('villa_de_leyva'))).toBe(true);
  });

  it('permite subir TXT, indexarlo en PostgreSQL, recuperarlo y protege borrado por sesión', async () => {
    const uniqueToken = `CañoCristales_${Date.now()}`;
    const content = Buffer.from(
      `Guía temporal de ${uniqueToken}: río de los cinco colores en La Macarena, Meta. Ideal para ecoturismo entre junio y noviembre con guía certificado.`,
      'utf8',
    );

    const uploadRes = await request(app)
      .post('/api/documents')
      .set('X-Session-Id', sessionA)
      .field('category', 'destinations')
      .attach('file', content, { filename: 'cano_cristales_test.txt', contentType: 'text/plain' });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.document.id;
    uploadedDocIds.push(docId);

    const searchRes = await request(app)
      .post('/api/documents/search')
      .set('X-Session-Id', sessionA)
      .send({ query: uniqueToken, limit: 3 });

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.fragments.some((f) => f.documentId === docId)).toBe(true);

    const forbiddenDel = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('X-Session-Id', sessionB);
    expect(forbiddenDel.status).toBe(403);
  });

  it('rechaza archivos con extensión no permitida (.exe)', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('X-Session-Id', sessionA)
      .attach('file', Buffer.from('MZ'), { filename: 'malo.exe', contentType: 'application/octet-stream' });

    expect(res.status).toBe(400);
  });
});
