import { z } from 'zod';
import { nominatimGeocode, nominatimReverse } from '../services/geo/nominatim.js';
import { overpassNearbyPois } from '../services/geo/overpass.js';
import { orsGeocode, orsRoute } from '../services/geo/ors.js';
import { haversineKm } from '../utils/haversine.js';

export const GeoQueryParamsSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('geocode'),
    query: z.string().trim().min(2).max(200),
  }),
  z.object({
    action: z.literal('reverse'),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  }),
  z.object({
    action: z.literal('pois'),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    radiusMeters: z.number().int().min(500).max(15000).default(5000),
    limit: z.number().int().min(1).max(12).default(8),
  }),
  z.object({
    action: z.literal('route'),
    originLat: z.number().min(-90).max(90),
    originLon: z.number().min(-180).max(180),
    destLat: z.number().min(-90).max(90),
    destLon: z.number().min(-180).max(180),
    profile: z.enum(['driving-car', 'foot-walking', 'cycling-regular']).default('driving-car'),
  }),
]);

/**
 * Herramienta 2 del sistema: Consulta geográfica (OSM Nominatim, Overpass y OpenRouteService).
 * Nunca inventa coordenadas, rutas ni distancias.
 */
export const geoQueryTool = {
  name: 'geo_query',
  description:
    'Consulta ubicaciones, puntos de interés, distancias reales por carretera y rutas usando OpenStreetMap y OpenRouteService.',
  parametersSchema: GeoQueryParamsSchema,

  async execute(rawParams) {
    const params = GeoQueryParamsSchema.parse(rawParams);

    if (params.action === 'geocode') {
      const orsRes = await orsGeocode(params.query);
      if (orsRes.status === 'ok') {
        return { tool: 'geo_query', action: 'geocode', ...orsRes };
      }
      const osmRes = await nominatimGeocode(params.query);
      return { tool: 'geo_query', action: 'geocode', ...osmRes };
    }

    if (params.action === 'reverse') {
      const osmRes = await nominatimReverse(params.lat, params.lon);
      return { tool: 'geo_query', action: 'reverse', ...osmRes };
    }

    if (params.action === 'pois') {
      const poiRes = await overpassNearbyPois({
        lat: params.lat,
        lon: params.lon,
        radiusMeters: params.radiusMeters,
        limit: params.limit,
      });
      return { tool: 'geo_query', action: 'pois', ...poiRes };
    }

    // action === 'route'
    const routeRes = await orsRoute(params);
    if (routeRes.status === 'ok') {
      return { tool: 'geo_query', action: 'route', ...routeRes };
    }

    // Si ORS no está disponible o falla, informamos el motivo y calculamos Haversine explícito
    const straightKm = haversineKm(
      params.originLat,
      params.originLon,
      params.destLat,
      params.destLon,
    );

    return {
      tool: 'geo_query',
      action: 'route',
      status: straightKm != null ? 'partial' : 'unavailable',
      provider: 'haversine_fallback',
      distanceKm: straightKm,
      durationMinutes: null,
      distanceType: straightKm != null ? 'LINEA_RECTA_CALCULADA' : 'NO_DISPONIBLE',
      routeGeoJson: null,
      warning: `Ruta por carretera no disponible (${routeRes.reason}). Se muestra distancia en línea recta calculada.`,
    };
  },
};
