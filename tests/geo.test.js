import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { haversineKm } from '../server/utils/haversine.js';

const sessionId = crypto.randomUUID();

describe('Herramienta geográfica geo_query y /api/geo', () => {
  it('haversineKm calcula distancia aproximada Bogotá -> Villa de Leyva', () => {
    const km = haversineKm(4.711, -74.072, 5.633, -73.524);
    expect(km).toBeGreaterThan(100);
    expect(km).toBeLessThan(150);
  });

  it('geocodifica Villa de Leyva mediante servicio real y usa caché en la segunda llamada', async () => {
    const res1 = await request(app)
      .post('/api/geo/query')
      .set('X-Session-Id', sessionId)
      .send({ action: 'geocode', query: 'Villa de Leyva, Boyacá, Colombia' });

    expect(res1.status).toBe(200);
    expect(res1.body.tool).toBe('geo_query');
    if (res1.body.status === 'ok') {
      expect(res1.body.lat).toBeGreaterThan(5.0);
      expect(res1.body.lon).toBeLessThan(-73.0);

      const res2 = await request(app)
        .post('/api/geo/query')
        .set('X-Session-Id', sessionId)
        .send({ action: 'geocode', query: 'Villa de Leyva, Boyacá, Colombia' });
      expect(res2.status).toBe(200);
      expect(res2.body.cached).toBe(true);
    } else {
      expect(['unavailable', 'not_found']).toContain(res1.body.status);
    }
  });

  it('cuando ORS no está disponible informa el fallo y devuelve LINEA_RECTA_CALCULADA sin inventar ruta', async () => {
    const res = await request(app)
      .post('/api/geo/query')
      .set('X-Session-Id', sessionId)
      .send({
        action: 'route',
        originLat: 4.711,
        originLon: -74.072,
        destLat: 5.633,
        destLon: -73.524,
      });

    expect(res.status).toBe(200);
    expect(res.body.tool).toBe('geo_query');
    if (res.body.distanceType === 'RUTA_ORS') {
      expect(res.body.routeGeoJson).toBeTruthy();
      expect(res.body.distanceKm).toBeGreaterThan(100);
    } else {
      expect(res.body.distanceType).toBe('LINEA_RECTA_CALCULADA');
      expect(res.body.routeGeoJson).toBeNull();
      expect(res.body.warning).toBeTruthy();
    }
  });

  it('valida parámetros de entrada en /api/geo/query', async () => {
    const res = await request(app)
      .post('/api/geo/query')
      .set('X-Session-Id', sessionId)
      .send({ action: 'reverse', lat: 999, lon: -74 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
