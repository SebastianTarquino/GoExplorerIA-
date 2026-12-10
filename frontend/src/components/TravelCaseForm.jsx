import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  Wallet,
  Calendar,
  Sparkles,
  UploadCloud,
  X,
  Trees,
  Mountain,
  Landmark,
  Utensils,
  Coffee,
  Camera,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { prepareImageForUpload } from '../utils/imageCompress.js';

const PREFERENCES = [
  { label: 'Naturaleza', icon: Trees },
  { label: 'Aventura', icon: Mountain },
  { label: 'Cultura', icon: Landmark },
  { label: 'Gastronomía', icon: Utensils },
  { label: 'Descanso', icon: Coffee },
  { label: 'Fotografía', icon: Camera },
];

const DURATIONS = [
  { value: 1, label: '1 día (Pasadía)' },
  { value: 2, label: '2 días (Fin de semana)' },
  { value: 3, label: '3 días' },
  { value: 5, label: '5 días' },
  { value: 7, label: '7 días o más' },
];

export default function TravelCaseForm({ prefillDestination = '' }) {
  const navigate = useNavigate();
  const [queryText, setQueryText] = useState('');
  const [budgetCop, setBudgetCop] = useState('');
  const [durationDays, setDurationDays] = useState('2');
  const [selectedPrefs, setSelectedPrefs] = useState(['Naturaleza']);
  const [originLabel, setOriginLabel] = useState('');
  const [coords, setCoords] = useState(null);
  const [geoStatus, setGeoStatus] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (prefillDestination) {
      setQueryText(
        `Quiero planear un viaje a ${prefillDestination} disfrutando su entorno, actividades locales y gastronomía.`,
      );
    }
  }, [prefillDestination]);

  function togglePref(pref) {
    setSelectedPrefs((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref],
    );
  }

  function handleRequestLocation() {
    setError('');
    if (!navigator.geolocation) {
      setGeoStatus('Tu navegador no soporta geolocalización.');
      return;
    }
    setGeoStatus('Solicitando autorización de ubicación…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000) / 1000;
        const lon = Math.round(pos.coords.longitude * 1000) / 1000;
        setCoords({ lat, lon });
        setGeoStatus(`Ubicación aproximada capturada (${lat}, ${lon})`);
      },
      (err) => {
        setCoords(null);
        setGeoStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Permiso denegado. Puedes escribir tu ciudad de origen.'
            : 'No se pudo obtener tu ubicación actual.',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  }

  async function processImageFile(file) {
    setError('');
    if (!file) return;
    try {
      const prepared = await prepareImageForUpload(file);
      setImageFile(prepared);
      setImagePreview(URL.createObjectURL(prepared));
    } catch (err) {
      setError(err.message);
      setImageFile(null);
      setImagePreview('');
    }
  }

  function handleImageDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processImageFile(file);
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('queryText', queryText.trim());
      if (budgetCop !== '') fd.append('budgetCop', String(Number(budgetCop)));
      if (durationDays) fd.append('durationDays', String(Number(durationDays)));
      fd.append('preferences', JSON.stringify(selectedPrefs));
      if (originLabel.trim()) fd.append('originLabel', originLabel.trim());
      if (coords) {
        fd.append('originLat', String(coords.lat));
        fd.append('originLon', String(coords.lon));
      }
      if (imageFile) fd.append('image', imageFile);

      const created = await api.createCase(fd);
      navigate(`/cases/${created.id}`);
    } catch (err) {
      const details = Array.isArray(err.details)
        ? err.details.map((d) => d.message).join('. ')
        : '';
      setError(details || err.message || 'No se pudo generar la experiencia.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-black/8 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/5 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-forest">
            <Sparkles className="h-3.5 w-3.5 text-pine" />
            Planificador Inteligente
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink">
            Diseña tu próxima experiencia
          </h2>
        </div>
        <p className="max-w-md text-xs text-muted">
          Nuestros agentes analizan tu solicitud, consultan documentos turísticos reales y verifican rutas en OpenStreetMap.
        </p>
      </div>

      {/* Composición horizontal de 2 columnas */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Columna izquierda: Origen, Presupuesto, Duración */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-black/8 bg-canvas p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="originLabel" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink">
                <MapPin className="h-3.5 w-3.5 text-pine" />
                Ubicación de origen
              </label>
              <button
                type="button"
                onClick={handleRequestLocation}
                className="inline-flex items-center gap-1 rounded-full border border-pine/30 bg-white px-3 py-1 text-xs font-medium text-forest transition hover:border-pine hover:bg-pine-soft"
              >
                <Navigation className="h-3 w-3 text-pine" />
                {coords ? 'Ubicación activa' : 'Usar ubicación actual'}
              </button>
            </div>
            <input
              id="originLabel"
              type="text"
              maxLength={120}
              value={originLabel}
              onChange={(e) => setOriginLabel(e.target.value)}
              placeholder="Ej. Bogotá, Medellín, Cali…"
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink transition focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
            />
            {geoStatus && (
              <p className="text-[11px] font-medium text-pine">{geoStatus}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label htmlFor="budgetCop" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink">
                <Wallet className="h-3.5 w-3.5 text-pine" />
                Presupuesto disponible (COP)
              </label>
              <input
                id="budgetCop"
                type="number"
                min={0}
                step={10000}
                value={budgetCop}
                onChange={(e) => setBudgetCop(e.target.value)}
                placeholder="Ej. 450000"
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink transition focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
              />
            </div>

            <div>
              <label htmlFor="durationDays" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink">
                <Calendar className="h-3.5 w-3.5 text-pine" />
                Duración del viaje
              </label>
              <select
                id="durationDays"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink transition focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
              >
                {DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Columna derecha: Preferencias, Descripción, Drag & Drop */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-ink">
              Preferencias turísticas
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {PREFERENCES.map(({ label, icon: Icon }) => {
                const active = selectedPrefs.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => togglePref(label)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-forest text-white shadow-xs'
                        : 'border border-black/10 bg-canvas text-ink hover:border-pine hover:bg-pine-soft'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="queryText" className="block text-xs font-semibold uppercase tracking-wide text-ink">
              Describe tu experiencia ideal *
            </label>
            <textarea
              id="queryText"
              required
              minLength={8}
              maxLength={2000}
              rows={3}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Ej. Busco un lugar tranquilo entre montañas o cafetales para desconectarme el fin de semana, hacer senderismo y probar comida local…"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink transition focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
            />
          </div>

          {/* Drag & Drop para imagen multimodal */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleImageDrop}
            className={`relative rounded-2xl border-2 border-dashed p-4 transition ${
              isDragging
                ? 'border-pine bg-pine-soft/60'
                : 'border-black/12 bg-canvas hover:border-pine/50'
            }`}
          >
            {imagePreview ? (
              <div className="flex items-center gap-4">
                <img
                  src={imagePreview}
                  alt="Referencia visual del viaje"
                  className="h-20 w-28 rounded-xl object-cover border border-black/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{imageFile?.name}</p>
                  <p className="text-xs text-muted">
                    Imagen lista para análisis multimodal con Gemini
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  className="rounded-lg border border-black/10 bg-white p-2 text-muted hover:text-red-600"
                  aria-label="Quitar imagen"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label htmlFor="imageInput" className="flex cursor-pointer items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-pine shadow-2xs">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-ink">
                    Arrastra una fotografía de inspiración o{' '}
                    <span className="text-pine underline">selecciónala</span>
                  </p>
                  <p className="text-xs text-muted">
                    Opcional · JPG, PNG o WebP (máx. 4 MB) — la IA analizará el paisaje
                  </p>
                </div>
                <input
                  id="imageInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => processImageFile(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-black/5 pt-5">
        <p className="text-xs text-muted">
          Persistencia garantizada en PostgreSQL · Respuestas con fuentes verificables
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-pine disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Orquestando agentes IA…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-warm" />
              Generar mi experiencia con IA
            </>
          )}
        </button>
      </div>
    </form>
  );
}
