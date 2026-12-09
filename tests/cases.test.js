import crypto from 'node:crypto';
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';

const sessionA = crypto.randomUUID();
const sessionB = crypto.randomUUID();
const createdIds = [];

describe('API /api/cases (persistencia real en PostgreSQL)', () => {
  afterAll(async () => {
    for (const id of createdIds) {
      await request(app).delete(`/api/cases/${id}`).set('X-Session-Id', sessionA);
    }
  });

  it('rechaza peticiones sin cabecera X-Session-Id', async () => {
    const res = await request(app).get('/api/cases');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('valida la longitud mínima de queryText', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'corto');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rechaza archivos con extensión/MIME de imagen pero magic bytes falsos', async () => {
    const fakePng = Buffer.from('esto no es una imagen png real');
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'Quiero conocer Villa de Leyva el fin de semana')
      .attach('image', fakePng, { filename: 'falso.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('crea, lista, consulta por ID y protege la propiedad por sesión en PostgreSQL', async () => {
    const createRes = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'Busco un destino de montaña tranquilo cerca de Bogotá')
      .field('budgetCop', '350000')
      .field('durationDays', '2')
      .field('preferences', JSON.stringify(['Naturaleza', 'Fotografía']))
      .field('originLabel', 'Bogotá')
      .field('originLat', '4.711099')
      .field('originLon', '-74.072092');

    expect(createRes.status).toBe(201);
    const created = createRes.body.case;
    createdIds.push(created.id);

    expect(created.status).toBe('PENDING');
    expect(created.originLat).toBe(4.711); // redondeo a 3 decimales
    expect(created.originLon).toBe(-74.072);
    expect(created.conversation?.id).toBeTruthy();

    const listRes = await request(app).get('/api/cases').set('X-Session-Id', sessionA);
    expect(listRes.status).toBe(200);
    expect(listRes.body.cases.some((c) => c.id === created.id)).toBe(true);

    const forbiddenRes = await request(app)
      .get(`/api/cases/${created.id}`)
      .set('X-Session-Id', sessionB);
    expect(forbiddenRes.status).toBe(403);

    const detailRes = await request(app)
      .get(`/api/cases/${created.id}`)
      .set('X-Session-Id', sessionA);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.case.id).toBe(created.id);

    const delRes = await request(app)
      .delete(`/api/cases/${created.id}`)
      .set('X-Session-Id', sessionA);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
    createdIds.pop();
  });
});
