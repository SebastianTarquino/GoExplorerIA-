import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { prepareImageForUpload } from '../utils/imageCompress.js';

const PREFERENCES = [
  'Naturaleza',
  'Aventura',
  'Cultura',
  'Gastronomía',
  'Relajación',
  'Ecoturismo',
  'Historia',
  'Fotografía',
];

const DURATIONS = [
  { value: 1, label: '1 día (pasadía)' },
  { value: 2, label: '2 días (fin de semana)' },
  { value: 3, label: '3 días' },
  { value: 5, label: '5 días' },
  { value: 7, label: '7 días o más' },
];

export default function TravelCaseForm() {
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
    setGeoStatus('Solicitando permiso de ubicación…');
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
            ? 'Permiso de ubicación denegado. Puedes escribir tu ciudad de origen.'
            : 'No se pudo obtener la ubicación actual.',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  }

  async function handleImageChange(e) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      setImagePreview('');
      return;
    }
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
      setError(details || err.message || 'No se pudo registrar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Nueva experiencia de viaje</h2>
          <p className="text-sm text-slate-500">
            Cuéntanos qué buscas, tu presupuesto y preferencias. Si quieres, adjunta una foto de referencia.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <label htmlFor="queryText" className="block text-sm font-medium text-slate-700">
            ¿Qué experiencia buscas? *
          </label>
          <textarea
            id="queryText"
            required
            minLength={8}
            maxLength={2000}
            rows={3}
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Ej. Quiero conocer un lugar natural, tranquilo y económico cerca de Bogotá para el fin de semana..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="budgetCop" className="block text-sm font-medium text-slate-700">
              Presupuesto estimado (COP)
            </label>
            <input
              id="budgetCop"
              type="number"
              min={0}
              step={10000}
              value={budgetCop}
              onChange={(e) => setBudgetCop(e.target.value)}
              placeholder="Ej. 350000"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="durationDays" className="block text-sm font-medium text-slate-700">
              Duración del viaje
            </label>
            <select
              id="durationDays"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {DURATIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="originLabel" className="block text-sm font-medium text-slate-700">
              Ciudad de origen (opcional)
            </label>
            <input
              id="originLabel"
              type="text"
              maxLength={120}
              value={originLabel}
              onChange={(e) => setOriginLabel(e.target.value)}
              placeholder="Ej. Bogotá, Medellín"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">Preferencias turísticas</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {PREFERENCES.map((pref) => {
              const active = selectedPrefs.includes(pref);
              return (
                <button
                  key={pref}
                  type="button"
                  onClick={() => togglePref(pref)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-slate-300 bg-slate-50 text-slate-700 hover:border-brand-500'
                  }`}
                >
                  {pref}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-dashed border-slate-300 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">Ubicación actual</span>
              <button
                type="button"
                onClick={handleRequestLocation}
                className="rounded-lg border border-brand-600 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
              >
                {coords ? 'Actualizar ubicación' : 'Usar mi ubicación'}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {geoStatus || 'Autoriza el acceso si deseas calcular rutas desde tu ubicación aproximada.'}
            </p>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 p-4">
            <label htmlFor="imageInput" className="block text-sm font-medium text-slate-700">
              Imagen de referencia (opcional, máx. 4 MB)
            </label>
            <input
              id="imageInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="mt-2 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand-700 hover:file:bg-brand-100"
            />
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Vista previa de referencia"
                className="mt-3 h-24 w-36 rounded-lg object-cover border border-slate-200"
              />
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500">
            Tu solicitud se guarda en PostgreSQL asociada a tu sesión anónima.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting ? 'Guardando experiencia…' : 'Analizar y planear viaje →'}
          </button>
        </div>
      </div>
    </form>
  );
}
