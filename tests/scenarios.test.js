import crypto from 'node:crypto';
import { describe, it, expect, afterAll, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { geoQueryTool } from '../server/tools/geoQuery.tool.js';
import * as geminiService from '../server/services/gemini.service.js';

const sessionId = crypto.randomUUID();
const createdIds = [];

const VALID_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('Escenarios adicionales de validación, contradicciones y fallos (Fase J)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    for (const id of createdIds) {
      await request(app).delete(`/api/cases/${id}`).set('X-Session-Id', sessionId);
    }
  });

  it('Escenario 2: solicitud sin presupuesto solicita aclaraciones (NEEDS_CLARIFICATION)', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionId)
      .field('queryText', 'Quiero viajar el próximo fin de semana a un lugar bonito')
      .field('durationDays', '2')
      .field('originLabel', 'Bogotá');

    expect(res.status).toBe(201);
    const c = res.body.case;
    createdIds.push(c.id);

    expect(['NEEDS_CLARIFICATION', 'COMPLETED']).toContain(c.status);
    expect(c.analyses?.length).toBe(1);
    if (c.status === 'NEEDS_CLARIFICATION') {
      expect(c.analyses[0].clarifications.length).toBeGreaterThan(0);
      expect(c.agentExecutions.map((a) => a.agentName)).toEqual(['analyst']);
    }
  });

  it('Escenario 3: solicitud sin ubicación no inventa distancias (NO_DISPONIBLE)', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionId)
      .field('queryText', 'Quiero visitar Villa de Leyva en Boyacá para turismo cultural y naturaleza')
      .field('budgetCop', '400000')
      .field('durationDays', '2');

    expect(res.status).toBe(201);
    const c = res.body.case;
    createdIds.push(c.id);

    if (c.recommendations?.length > 0) {
      for (const rec of c.recommendations) {
        expect(rec.distanceKm).toBeNull();
        expect(rec.distanceType).toBe('NO_DISPONIBLE');
      }
    }
  });

  it('Escenario 4: imagen con descripción ambigua solicita aclaraciones', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionId)
      .field('queryText', 'Quiero ir a un sitio parecido a esta foto')
      .attach('image', VALID_1X1_PNG, { filename: 'foto.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    const c = res.body.case;
    createdIds.push(c.id);

    expect(c.status).toBe('NEEDS_CLARIFICATION');
    expect(c.analyses[0].insufficientInfo).toBe(true);
    expect(c.analyses[0].clarifications.length).toBeGreaterThan(0);
  });

  it('Escenario 5: información contradictoria detiene el flujo y reporta contradicciones', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionId)
      .field(
        'queryText',
        'Quiero hospedarme 3 días en hotel 5 estrellas todo incluido con vuelos en primera clase y spa por 50000 pesos COP en total',
      )
      .field('budgetCop', '50000')
      .field('durationDays', '3')
      .field('originLabel', 'Bogotá');

    expect(res.status).toBe(201);
    const c = res.body.case;
    createdIds.push(c.id);

    expect(c.status).toBe('NEEDS_CLARIFICATION');
    expect(c.analyses[0].contradicciones?.length ?? c.analyses[0].contradictions?.length).toBeGreaterThan(0);
    expect(c.agentExecutions.map((a) => a.agentName)).toEqual(['analyst']);
  });

  it('Escenario 8: fallo del servicio de geolocalización informa indisponibilidad sin inventar datos', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network timeout'));

    const geoRes = await geoQueryTool.execute({
      action: 'geocode',
      query: 'LugarInexistentePruebaTimeout12345',
    });
    expect(geoRes.status).toBe('unavailable');
    expect(geoRes.reason).toBeTruthy();

    const routeRes = await geoQueryTool.execute({
      action: 'route',
      originLat: 4.711,
      originLon: -74.072,
      destLat: 5.633,
      destLon: -73.524,
    });
    expect(routeRes.distanceType).toBe('LINEA_RECTA_CALCULADA');
    expect(routeRes.routeGeoJson).toBeNull();
    expect(routeRes.warning).toBeTruthy();
  });

  it('Escenario 9: fallo de la API de Gemini registra FAILED en PostgreSQL y responde error controlado', async () => {
    vi.spyOn(geminiService, 'generateStructuredJson').mockRejectedValue(
      new Error('Fallo simulado de Gemini API'),
    );

    const res = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionId)
      .field('queryText', 'Quiero viajar a Salento Quindío 3 días con 600000 COP')
      .field('budgetCop', '600000')
      .field('durationDays', '3');

    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();

    // Verificamos que el caso quedó registrado con estado FAILED en PostgreSQL
    const listRes = await request(app).get('/api/cases').set('X-Session-Id', sessionId);
    const failedCase = listRes.body.cases.find((c) => c.status === 'FAILED');
    expect(failedCase).toBeTruthy();
    if (failedCase) createdIds.push(failedCase.id);
  });
});
