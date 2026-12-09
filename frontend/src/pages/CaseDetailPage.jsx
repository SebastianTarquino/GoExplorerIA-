import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import MapView from '../components/MapView.jsx';
import CaseChat from '../components/CaseChat.jsx';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  NEEDS_CLARIFICATION: 'bg-sky-50 text-sky-800 border-sky-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  FAILED: 'bg-red-50 text-red-800 border-red-200',
  OUT_OF_SCOPE: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DISTANCE_LABELS = {
  RUTA_ORS: 'Ruta verificada (OpenRouteService)',
  LINEA_RECTA_CALCULADA: 'Distancia en línea recta calculada (Haversine)',
  NO_DISPONIBLE: 'Distancia no disponible',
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
  const [confirmingId, setConfirmingId] = useState('');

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

  async function handleConfirmItinerary(itinerary) {
    if (confirmingId) return;
    const ok = window.confirm(
      `¿Confirmas que deseas guardar definitivamente el itinerario "${itinerary.title}" en PostgreSQL?`,
    );
    if (!ok) return;

    setConfirmingId(itinerary.id);
    setError('');
    try {
      await api.confirmItinerary(itinerary.id, itinerary.confirmationToken);
      const refreshed = await api.getCase(id);
      setTravelCase(refreshed);
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirmingId('');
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
  const recommendations = travelCase.recommendations || [];
  const latestItinerary = travelCase.itineraries?.[0] || null;

  const hasOrigin = typeof travelCase.originLat === 'number' && typeof travelCase.originLon === 'number';
  const origin = hasOrigin
    ? { lat: travelCase.originLat, lon: travelCase.originLon, label: travelCase.originLabel }
    : null;

  const destinations = recommendations.map((r) => ({
    id: r.id,
    name: r.destinationName,
    locationLabel: r.locationLabel,
    lat: r.latitude,
    lon: r.longitude,
    distanceKm: r.distanceKm,
    distanceType: r.distanceType,
  }));

  const pois = recommendations.flatMap((r) => (Array.isArray(r.pois) ? r.pois : []));
  const routes = recommendations.map((r) => r.routeGeoJson).filter(Boolean);

  // Agrupar actividades por día
  const daysMap = new Map();
  for (const act of latestItinerary?.activities || []) {
    if (!daysMap.has(act.dayNumber)) daysMap.set(act.dayNumber, []);
    daysMap.get(act.dayNumber).push(act);
  }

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
                    {reanalyzing ? 'Procesando agentes…' : 'Enviar aclaración y planear'}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      {recommendations.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Destinos recomendados (Agente 2 — Investigador)
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {recommendations.map((rec) => (
              <article key={rec.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{rec.destinationName}</h3>
                    <p className="text-xs text-slate-500">{rec.locationLabel}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    {rec.verificationLevel}
                  </span>
                </div>

                <p className="text-sm text-slate-700">{rec.description}</p>
                <p className="text-xs text-slate-600">
                  <strong>Motivo:</strong> {rec.reason}
                </p>

                <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <div>
                    <strong>Distancia:</strong>{' '}
                    {rec.distanceKm != null ? `${rec.distanceKm} km` : 'No verificada'} ·{' '}
                    <span className="text-slate-500">{DISTANCE_LABELS[rec.distanceType]}</span>
                    {rec.durationMinutes != null ? ` (~${rec.durationMinutes} min)` : ''}
                  </div>
                  <div>
                    <strong>Presupuesto estimado:</strong>{' '}
                    {rec.estimatedBudgetCop != null
                      ? `$${rec.estimatedBudgetCop.toLocaleString('es-CO')} COP (estimación)`
                      : 'No estimado'}
                  </div>
                  <div>
                    <strong>Actividades:</strong> {(rec.possibleActivities || []).join(', ')}
                  </div>
                  {rec.sourceReferences?.length > 0 && (
                    <div>
                      <strong>Fuentes:</strong>{' '}
                      {rec.sourceReferences.map((s) => s.sourceTitle).join(' · ')}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {(origin || destinations.length > 0) && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Mapa interactivo (origen, destinos, POIs y rutas)
          </h2>
          <MapView origin={origin} destinations={destinations} pois={pois} routes={routes} />
        </section>
      )}

      {latestItinerary && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  latestItinerary.status === 'SAVED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {latestItinerary.status === 'SAVED' ? 'Itinerario guardado' : 'Borrador (pendiente de confirmar)'}
              </span>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{latestItinerary.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{latestItinerary.summary}</p>
            </div>

            {latestItinerary.status === 'DRAFT' && (
              <button
                type="button"
                onClick={() => handleConfirmItinerary(latestItinerary)}
                disabled={confirmingId === latestItinerary.id}
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
              >
                {confirmingId === latestItinerary.id ? 'Guardando…' : 'Confirmar y guardar itinerario'}
              </button>
            )}
          </div>

          {latestItinerary.estimatedTotalCop != null && (
            <p className="text-sm font-medium text-slate-800">
              Costo total estimado: ${latestItinerary.estimatedTotalCop.toLocaleString('es-CO')} COP{' '}
              <span className="text-xs font-normal text-slate-500">(valor referencial estimado)</span>
            </p>
          )}

          {Array.isArray(latestItinerary.warnings) && latestItinerary.warnings.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Advertencias:</strong> {latestItinerary.warnings.join(' · ')}
            </div>
          )}

          <div className="space-y-4">
            {[...daysMap.entries()].map(([dayNum, acts]) => (
              <div key={dayNum} className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-brand-700">Día {dayNum}</h3>
                <ul className="mt-2 divide-y divide-slate-100">
                  {acts.map((act) => (
                    <li key={act.id} className="py-2.5 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {act.timeSlot} — {act.title}
                        </span>
                        {act.estimatedCostCop != null && (
                          <span className="text-xs text-slate-600">
                            ~${act.estimatedCostCop.toLocaleString('es-CO')} COP
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{act.placeName}</p>
                      <p className="mt-1 text-xs text-slate-700">{act.description}</p>
                      {act.sourceLabel && (
                        <p className="mt-0.5 text-[11px] text-slate-400">Fuente: {act.sourceLabel}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <CaseChat
        key={travelCase.id}
        caseId={travelCase.id}
        initialMessages={travelCase.conversation?.messages || []}
      />

      {travelCase.agentExecutions?.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Trazabilidad de agentes y herramientas
          </h2>
          <ul className="space-y-2 text-xs">
            {travelCase.agentExecutions.map((ex) => (
              <li key={ex.id} className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    #{ex.stepOrder} · Agente {ex.agentName}
                  </span>
                  <span className="text-slate-500">
                    {ex.status} {ex.durationMs != null ? `· ${ex.durationMs} ms` : ''}
                  </span>
                </div>
                {ex.toolExecutions?.length > 0 && (
                  <ul className="pl-3 border-l-2 border-brand-200 space-y-1">
                    {ex.toolExecutions.map((t) => (
                      <li key={t.id} className="flex items-center justify-between text-[11px] text-slate-600">
                        <span>Herramienta: <strong>{t.toolName}</strong></span>
                        <span>{t.status} {t.durationMs != null ? `(${t.durationMs} ms)` : ''}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
