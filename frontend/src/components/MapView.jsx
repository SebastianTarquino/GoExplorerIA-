import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function FitViewport({ origin, destinations }) {
  const map = useMap();
  useEffect(() => {
    const points = [];
    if (origin) points.push([origin.lat, origin.lon]);
    for (const d of destinations) {
      if (typeof d.lat === 'number' && typeof d.lon === 'number') {
        points.push([d.lat, d.lon]);
      }
    }
    if (points.length >= 2) {
      map.fitBounds(points, { padding: [36, 36], maxZoom: 13 });
    } else if (points.length === 1) {
      map.setView(points[0], 12);
    }
  }, [origin, destinations, map]);
  return null;
}

/**
 * Mapa interactivo con Leaflet + OpenStreetMap.
 * Muestra origen, destinos recomendados, puntos de interés y rutas GeoJSON de ORS.
 */
export default function MapView({
  origin = null,
  destinations = [],
  pois = [],
  routes = [],
  height = '340px',
}) {
  const center = origin
    ? [origin.lat, origin.lon]
    : destinations[0]?.lat != null
      ? [destinations[0].lat, destinations[0].lon]
      : [4.711, -74.072];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" style={{ height }}>
      <MapContainer center={center} zoom={6} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitViewport origin={origin} destinations={destinations} />

        {routes
          .filter(Boolean)
          .map((geojson, idx) => (
            <GeoJSON
              key={`route-${idx}`}
              data={geojson}
              style={{ color: '#0f766e', weight: 4, opacity: 0.85 }}
            />
          ))}

        {origin && (
          <Marker position={[origin.lat, origin.lon]}>
            <Popup>
              <strong>Tu ubicación de origen</strong>
              {origin.label && <div className="text-xs text-slate-600">{origin.label}</div>}
            </Popup>
          </Marker>
        )}

        {destinations
          .filter((d) => typeof d.lat === 'number' && typeof d.lon === 'number')
          .map((d, idx) => (
            <Marker key={d.id || idx} position={[d.lat, d.lon]}>
              <Popup>
                <strong>{d.name}</strong>
                {d.locationLabel && <div className="text-xs text-slate-600">{d.locationLabel}</div>}
                {d.distanceKm != null && (
                  <div className="mt-1 text-xs font-medium text-brand-700">
                    {d.distanceKm} km ({d.distanceType === 'RUTA_ORS' ? 'ruta ORS' : 'línea recta'})
                  </div>
                )}
              </Popup>
            </Marker>
          ))}

        {pois
          .filter((p) => typeof p.lat === 'number' && typeof p.lon === 'number')
          .map((p, idx) => (
            <CircleMarker
              key={`poi-${idx}-${p.name}`}
              center={[p.lat, p.lon]}
              radius={6}
              pathOptions={{ color: '#0369a1', fillColor: '#38bdf8', fillOpacity: 0.85 }}
            >
              <Popup>
                <strong>{p.name}</strong>
                <div className="text-xs text-slate-500">{p.category}</div>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>
    </div>
  );
}
