import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Corrige rutas de iconos de Leaflet en bundles de Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

/**
 * Mapa interactivo con Leaflet + OpenStreetMap.
 * Muestra el origen del usuario y los destinos recomendados cuando existan.
 */
export default function MapView({ origin, destinations = [], height = '320px' }) {
  const center = origin
    ? [origin.lat, origin.lon]
    : destinations[0]?.lat != null
      ? [destinations[0].lat, destinations[0].lon]
      : [4.711, -74.072]; // Colombia (Bogotá) por defecto si no hay origen

  const zoom = origin || destinations.length > 0 ? 11 : 6;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" style={{ height }}>
      <MapContainer center={center} zoom={zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={center} />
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
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
