import { config } from '../../config/env.js';
import { getGeoCache, makeGeoCacheKey, setGeoCache } from './cache.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const TIMEOUT_MS = 10_000;
const POI_TTL_MS = 24 * 60 * 60 * 1000;

export async function overpassNearbyPois({ lat, lon, radiusMeters = 5000, limit = 8 }) {
  const rLat = Math.round(lat * 1000) / 1000;
  const rLon = Math.round(lon * 1000) / 1000;
  const cacheKey = makeGeoCacheKey('overpass', 'pois', { rLat, rLon, radiusMeters, limit });
  const cached = await getGeoCache(cacheKey);
  if (cached) return { ...cached, cached: true };

  const query = `
[out:json][timeout:8];
(
  node["tourism"~"attraction|viewpoint|museum|camp_site"](around:${radiusMeters},${rLat},${rLon});
  way["tourism"~"attraction|viewpoint|museum"](around:${radiusMeters},${rLat},${rLon});
  node["leisure"="park"](around:${radiusMeters},${rLat},${rLon});
  node["natural"~"waterfall|peak"](around:${radiusMeters},${rLat},${rLon});
);
out center ${limit * 2};
`.trim();

  let lastReason = 'No se pudo consultar Overpass';
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': config.nominatim.userAgent,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        lastReason = `HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      const seen = new Set();
      const pois = [];

      for (const el of data.elements || []) {
        const name = el.tags?.name;
        const pLat = el.lat ?? el.center?.lat;
        const pLon = el.lon ?? el.center?.lon;
        if (!name || typeof pLat !== 'number' || typeof pLon !== 'number') continue;
        if (seen.has(name)) continue;
        seen.add(name);

        pois.push({
          name,
          category: el.tags?.tourism || el.tags?.natural || el.tags?.leisure || 'poi',
          lat: pLat,
          lon: pLon,
        });
        if (pois.length >= limit) break;
      }

      const result = { status: 'ok', provider: 'overpass', pois };
      await setGeoCache(cacheKey, 'overpass', result, POI_TTL_MS);
      return { ...result, cached: false };
    } catch (err) {
      lastReason = err.message;
    }
  }

  return { status: 'unavailable', provider: 'overpass', pois: [], reason: lastReason };
}
