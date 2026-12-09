import { config } from '../../config/env.js';
import { getGeoCache, makeGeoCacheKey, setGeoCache } from './cache.js';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const TIMEOUT_MS = 8000;

export async function nominatimGeocode(query) {
  const normalized = query.trim();
  const cacheKey = makeGeoCacheKey('nominatim', 'geocode', { q: normalized.toLowerCase() });
  const cached = await getGeoCache(cacheKey);
  if (cached) return { ...cached, cached: true };

  const url = new URL(`${NOMINATIM_BASE}/search`);
  url.searchParams.set('q', normalized);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('accept-language', 'es');

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': config.nominatim.userAgent },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      return { status: 'unavailable', provider: 'nominatim', reason: `HTTP ${res.status}` };
    }
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      return { status: 'not_found', provider: 'nominatim', reason: 'Ubicación no encontrada en OpenStreetMap' };
    }
    const first = items[0];
    const result = {
      status: 'ok',
      provider: 'nominatim',
      label: first.display_name,
      lat: Number(first.lat),
      lon: Number(first.lon),
    };
    await setGeoCache(cacheKey, 'nominatim', result);
    return { ...result, cached: false };
  } catch (err) {
    return { status: 'unavailable', provider: 'nominatim', reason: err.message };
  }
}

export async function nominatimReverse(lat, lon) {
  const rLat = Math.round(lat * 1000) / 1000;
  const rLon = Math.round(lon * 1000) / 1000;
  const cacheKey = makeGeoCacheKey('nominatim', 'reverse', { rLat, rLon });
  const cached = await getGeoCache(cacheKey);
  if (cached) return { ...cached, cached: true };

  const url = new URL(`${NOMINATIM_BASE}/reverse`);
  url.searchParams.set('lat', String(rLat));
  url.searchParams.set('lon', String(rLon));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('accept-language', 'es');

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': config.nominatim.userAgent },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      return { status: 'unavailable', provider: 'nominatim', reason: `HTTP ${res.status}` };
    }
    const data = await res.json();
    if (!data?.display_name) {
      return { status: 'not_found', provider: 'nominatim', reason: 'Sin dirección verificable' };
    }
    const result = {
      status: 'ok',
      provider: 'nominatim',
      label: data.display_name,
      lat: rLat,
      lon: rLon,
    };
    await setGeoCache(cacheKey, 'nominatim', result);
    return { ...result, cached: false };
  } catch (err) {
    return { status: 'unavailable', provider: 'nominatim', reason: err.message };
  }
}
