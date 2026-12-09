import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import MapView from '../components/MapView.jsx';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  NEEDS_CLARIFICATION: 'bg-sky-50 text-sky-800 border-sky-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  FAILED: 'bg-red-50 text-red-800 border-red-200',
  OUT_OF_SCOPE: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function CaseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [travelCase, setTravelCase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getCase(id)
      .then((c) => {
        if (active) setTravelCase(c);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDelete() {
    if (deleting || !window.confirm('¿Deseas eliminar este caso de viaje?')) return;
    setDeleting(true);
    try {
      await api.deleteCase(id);
      navigate('/history');
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Cargando caso de viaje…</div>;
  }

  if (error || !travelCase) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error || 'Caso no encontrado'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
          ← Volver al inicio
        </Link>
      </div>
    );
  }

  const hasOrigin = typeof travelCase.originLat === 'number' && typeof travelCase.originLon === 'number';
  const origin = hasOrigin
    ? { lat: travelCase.originLat, lon: travelCase.originLon, label: travelCase.originLabel }
    : null;

  const destinations = (travelCase.recommendations || []).map((r) => ({
    id: r.id,
    name: r.destinationName,
    locationLabel: r.locationLabel,
    lat: r.latitude,
    lon: r.longitude,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/history" className="text-xs font-medium text-brand-700 hover:underline">
            ← Volver al historial
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Detalle de experiencia</h1>
          <p className="text-xs text-slate-500">
            ID: {travelCase.id} · Creado el {new Date(travelCase.createdAt).toLocaleString('es-CO')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              STATUS_STYLES[travelCase.status] || 'bg-slate-100 text-slate-700'
            }`}
          >
            {travelCase.status}
          </span>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? 'Eliminando…' : 'Eliminar caso'}
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Solicitud</h2>
          <p className="mt-1 text-slate-900">{travelCase.queryText}</p>
        </div>

        <dl className="grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Presupuesto</dt>
            <dd className="font-medium text-slate-900">
              {travelCase.budgetCop != null
                ? `$${travelCase.budgetCop.toLocaleString('es-CO')} COP`
                : 'No especificado'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Duración</dt>
            <dd className="font-medium text-slate-900">
              {travelCase.durationDays ? `${travelCase.durationDays} día(s)` : 'No especificada'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Origen</dt>
            <dd className="font-medium text-slate-900">
              {travelCase.originLabel || (hasOrigin ? `${travelCase.originLat}, ${travelCase.originLon}` : 'No especificado')}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Preferencias</dt>
            <dd className="font-medium text-slate-900">
              {Array.isArray(travelCase.preferences) && travelCase.preferences.length > 0
                ? travelCase.preferences.join(', ')
                : 'Ninguna'}
            </dd>
          </div>
        </dl>
      </section>

      {travelCase.status === 'PENDING' && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <strong>Caso persistido en PostgreSQL.</strong> El análisis multimodal con Gemini, la recuperación RAG,
          las rutas con OpenRouteService y los agentes especializados se conectarán en las siguientes fases (E–H).
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Mapa interactivo</h2>
        <MapView origin={origin} destinations={destinations} />
      </section>
    </div>
  );
}
