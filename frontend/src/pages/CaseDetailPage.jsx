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

  const [clarificationText, setClarificationText] = useState('');
  const [clarifyBudget, setClarifyBudget] = useState('');
  const [reanalyzing, setReanalyzing] = useState(false);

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

  async function handleReanalyze(e) {
    e.preventDefault();
    if (reanalyzing) return;
    setError('');
    setReanalyzing(true);
    try {
      const payload = {};
      if (clarificationText.trim()) payload.clarificationText = clarificationText.trim();
      if (clarifyBudget !== '') payload.budgetCop = Number(clarifyBudget);
      const updated = await api.analyzeCase(id, payload);
      setTravelCase(updated);
      setClarificationText('');
      setClarifyBudget('');
    } catch (err) {
      setError(err.message);
    } finally {
      setReanalyzing(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Cargando caso de viaje…</div>;
  }

  if (error && !travelCase) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error || 'Caso no encontrado'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
          ← Volver al inicio
        </Link>
      </div>
    );
  }

  const latestAnalysis = travelCase.analyses?.[0] || null;
  const structured = latestAnalysis?.rawStructuredJson || null;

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

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Solicitud</h2>
          <p className="mt-1 whitespace-pre-line text-slate-900">{travelCase.queryText}</p>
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

      {structured && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Análisis multimodal (Agente 1 — Analista)
            </h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              {structured.tipo_experiencia}
            </span>
          </div>

          {structured.analisis_imagen && (
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <strong className="block text-xs uppercase text-slate-500">Análisis de imagen adjunta</strong>
              <p className="mt-1">{structured.analisis_imagen}</p>
            </div>
          )}

          {Array.isArray(structured.contradicciones) && structured.contradicciones.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <strong className="block text-xs uppercase">Contradicciones detectadas</strong>
              <ul className="mt-1 list-disc pl-5 space-y-1">
                {structured.contradicciones.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(structured.aclaraciones) && structured.aclaraciones.length > 0 && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 space-y-3">
              <div>
                <strong className="block text-xs uppercase">Aclaraciones solicitadas</strong>
                <ul className="mt-1 list-disc pl-5 space-y-1">
                  {structured.aclaraciones.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>

              {travelCase.status === 'NEEDS_CLARIFICATION' && (
                <form onSubmit={handleReanalyze} className="space-y-3 border-t border-sky-200 pt-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={clarificationText}
                      onChange={(e) => setClarificationText(e.target.value)}
                      placeholder="Responde aquí con más detalles…"
                      className="sm:col-span-2 rounded-lg border border-sky-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={clarifyBudget}
                      onChange={(e) => setClarifyBudget(e.target.value)}
                      placeholder="Presupuesto COP (opcional)"
                      className="rounded-lg border border-sky-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reanalyzing || (!clarificationText.trim() && clarifyBudget === '')}
                    className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                  >
                    {reanalyzing ? 'Reanalizando…' : 'Enviar aclaración y reanalizar'}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="grid gap-4 text-xs text-slate-600 sm:grid-cols-2">
            <div>
              <span className="font-semibold text-slate-700">Términos de búsqueda: </span>
              {structured.terminos_busqueda?.join(', ') || 'Ninguno'}
            </div>
            <div>
              <span className="font-semibold text-slate-700">Herramientas sugeridas: </span>
              {structured.herramientas_requeridas?.join(', ') || 'Ninguna'}
            </div>
          </div>
        </section>
      )}

      {travelCase.status === 'PENDING' && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <strong>Análisis inicial completado.</strong> La recuperación RAG de documentos (Fase F), las rutas
          geográficas (Fase G) y los agentes Investigador y Planificador (Fase H) se integrarán en las siguientes fases.
        </section>
      )}

      {travelCase.agentExecutions?.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Trazabilidad de agentes
          </h2>
          <ul className="space-y-2 text-xs">
            {travelCase.agentExecutions.map((ex) => (
              <li key={ex.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <span className="font-medium text-slate-800">
                  #{ex.stepOrder} · Agente {ex.agentName}
                </span>
                <span className="text-slate-500">
                  {ex.status} {ex.durationMs != null ? `· ${ex.durationMs} ms` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Mapa interactivo</h2>
        <MapView origin={origin} destinations={destinations} />
      </section>
    </div>
  );
}
