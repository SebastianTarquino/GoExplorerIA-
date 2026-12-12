import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';

describe('API base', () => {
  it('GET /api/health responde ok sin exponer credenciales', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.integrations).toEqual({
      gemini: expect.any(Boolean),
      openRouteService: expect.any(Boolean),
      database: expect.any(Boolean),
      databaseConnected: expect.any(Boolean),
    });
    const raw = JSON.stringify(res.body);
    if (process.env.GEMINI_API_KEY) expect(raw).not.toContain(process.env.GEMINI_API_KEY);
  });

  it('ruta inexistente devuelve 404 con formato uniforme', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('JSON malformado devuelve 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{malo');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('aplica cabeceras de seguridad (helmet)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sirve la documentación OpenAPI y Swagger UI en /api/docs', async () => {
    const specRes = await request(app).get('/api/docs/openapi.json');
    expect(specRes.status).toBe(200);
    expect(specRes.body.openapi).toBe('3.0.3');
    expect(specRes.body.paths['/cases']).toBeTruthy();

    const uiRes = await request(app).get('/api/docs');
    expect(uiRes.status).toBe(200);
    expect(uiRes.text).toContain('SwaggerUIBundle');
  });
});
