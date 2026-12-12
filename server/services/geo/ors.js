import { config } from '../../config/env.js';
import { getGeoCache, makeGeoCacheKey, setGeoCache } from './cache.js';

const ORS_BASE = 'https://api.heigit.org/openrouteservice';
const TIMEOUT_MS = 8000;
const ROUTE_TTL_MS = 24 * 60 * 60 * 1000;

export async function orsGeocode(query) {
  if (!config.ors.apiKey) {
    return { status: 'unavailable', provider: 'ors', reason: 'ORS_API_KEY no configurada' };
  }

  const normalized = query.trim();
  const cacheKey = makeGeoCacheKey('ors', 'geocode', { q: normalized.toLowerCase() });
  const cached = await getGeoCache(cacheKey);
  if (cached) return { ...cached, cached: true };

  const url = new URL(`${ORS_BASE}/geocode/search`);
  url.searchParams.set('api_key', config.ors.apiKey);
  url.searchParams.set('text', normalized);
  url.searchParams.set('size', '1');

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) {
      return { status: 'unavailable', provider: 'ors', reason: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const feat = data.features?.[0];
    if (!feat?.geometry?.coordinates) {
      return { status: 'not_found', provider: 'ors', reason: 'Ubicación no encontrada en ORS' };
    }
    const [lon, lat] = feat.geometry.coordinates;
    const result = {
      status: 'ok',
      provider: 'ors',
      label: feat.properties?.label || normalized,
      lat,
      lon,
    };
    await setGeoCache(cacheKey, 'ors', result);
    return { ...result, cached: false };
  } catch (err) {
    return { status: 'unavailable', provider: 'ors', reason: err.message };
  }
}

export async function orsRoute({
  originLat,
  originLon,
  destLat,
  destLon,
  profile = 'driving-car',
}) {
  if (!config.ors.apiKey) {
    return { status: 'unavailable', provider: 'ors', reason: 'ORS_API_KEY no configurada' };
  }

  const cacheKey = makeGeoCacheKey('ors', 'route', {
    originLat: Math.round(originLat * 1000) / 1000,
    originLon: Math.round(originLon * 1000) / 1000,
    destLat: Math.round(destLat * 1000) / 1000,
    destLon: Math.round(destLon * 1000) / 1000,
    profile,
  });
  const cached = await getGeoCache(cacheKey);
  if (cached) return { ...cached, cached: true };

  try {
    const res = await fetch(`${ORS_BASE}/v2/directions/${profile}/geojson`, {
      method: 'POST',
      headers: {
        Authorization: config.ors.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        coordinates: [
          [originLon, originLat],
          [destLon, destLat],
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      return { status: 'unavailable', provider: 'ors', reason: `HTTP ${res.status}` };
    }

    const geojson = await res.json();
    const summary = geojson.features?.[0]?.properties?.summary;
    if (!summary) {
      return { status: 'unavailable', provider: 'ors', reason: 'ORS no devolvió resumen de ruta' };
    }

    const result = {
      status: 'ok',
      provider: 'ors',
      distanceKm: Math.round((summary.distance / 1000) * 10) / 10,
      durationMinutes: Math.round(summary.duration / 60),
      distanceType: 'RUTA_ORS',
      routeGeoJson: geojson,
    };
    await setGeoCache(cacheKey, 'ors', result, ROUTE_TTL_MS);
    return { ...result, cached: false };
  } catch (err) {
    return { status: 'unavailable', provider: 'ors', reason: err.message };
  }
}
