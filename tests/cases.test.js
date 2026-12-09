import crypto from 'node:crypto';
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';

const sessionA = crypto.randomUUID();
const sessionB = crypto.randomUUID();
const createdIds = [];

// PNG válido 1x1 píxel (verde) para probar análisis multimodal real
const VALID_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('API /api/cases + Agente 1 Analista (PostgreSQL + Gemini real)', () => {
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

  it('analiza solicitud multimodal válida, guarda Analysis + AgentExecution y protege sesión', async () => {
    const createRes = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'Quiero conocer un lugar natural, tranquilo y económico cerca de Bogotá para el fin de semana')
      .field('budgetCop', '350000')
      .field('durationDays', '2')
      .field('preferences', JSON.stringify(['Naturaleza', 'Fotografía']))
      .field('originLabel', 'Bogotá')
      .field('originLat', '4.711099')
      .field('originLon', '-74.072092')
      .attach('image', VALID_1X1_PNG, { filename: 'paisaje.png', contentType: 'image/png' });

    expect(createRes.status).toBe(201);
    const created = createRes.body.case;
    createdIds.push(created.id);

    expect(created.originLat).toBe(4.711);
    expect(created.originLon).toBe(-74.072);
    expect(created.status).toBe('COMPLETED');
    expect(created.analyses?.length).toBe(1);
    expect(created.analyses[0].inDomain).toBe(true);
    expect(created.analyses[0].imageAnalysis).toBeTruthy();

    // Orquestación de 3 agentes + herramientas verificables
    expect(created.agentExecutions?.map((a) => a.agentName)).toEqual([
      'analyst',
      'researcher',
      'planner',
    ]);
    const researcherExec = created.agentExecutions.find((a) => a.agentName === 'researcher');
    expect(researcherExec.toolExecutions?.length).toBeGreaterThan(0);
    expect(created.recommendations?.length).toBeGreaterThan(0);
    expect(created.itineraries?.length).toBe(1);
    expect(created.itineraries[0].status).toBe('DRAFT');
    expect(created.itineraries[0].activities?.length).toBeGreaterThan(0);

    // Herramienta 3: confirmar y guardar itinerario en PostgreSQL
    const itinerary = created.itineraries[0];
    const noTokenRes = await request(app)
      .post(`/api/itineraries/${itinerary.id}/confirm`)
      .set('X-Session-Id', sessionA)
      .send({ confirmationToken: crypto.randomUUID() });
    expect(noTokenRes.status).toBe(409);

    const confirmRes = await request(app)
      .post(`/api/itineraries/${itinerary.id}/confirm`)
      .set('X-Session-Id', sessionA)
      .send({ confirmationToken: itinerary.confirmationToken });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.status).toBe('SAVED');

    const forbiddenRes = await request(app)
      .get(`/api/cases/${created.id}`)
      .set('X-Session-Id', sessionB);
    expect(forbiddenRes.status).toBe(403);
  });

  it('detecta consulta ajena al propósito de la aplicación (OUT_OF_SCOPE) y detiene el orquestador', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'Resuelve esta ecuación diferencial de segundo orden paso a paso por favor');

    expect(res.status).toBe(201);
    const created = res.body.case;
    createdIds.push(created.id);

    expect(created.status).toBe('OUT_OF_SCOPE');
    expect(created.analyses[0].inDomain).toBe(false);
    // El orquestador NO debe ejecutar Investigador ni Planificador
    expect(created.agentExecutions?.map((a) => a.agentName)).toEqual(['analyst']);
  });
});
