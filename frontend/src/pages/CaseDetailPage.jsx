import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Route,
  Sparkles,
  Trash2,
  Wallet,
  AlertTriangle,
  BookOpen,
  Activity,
} from 'lucide-react';
import { api } from '../services/api.js';
import MapView from '../components/MapView.jsx';
import CaseChat from '../components/CaseChat.jsx';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  NEEDS_CLARIFICATION: 'bg-sky-50 text-sky-800 border-sky-200',
  COMPLETED: 'bg-pine-soft text-forest border-pine/20',
  FAILED: 'bg-red-50 text-red-800 border-red-200',
  OUT_OF_SCOPE: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DISTANCE_LABELS = {
  RUTA_ORS: 'Ruta verificada (ORS)',
  LINEA_RECTA_CALCULADA: 'Línea recta calculada (Haversine)',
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
  const [activeDay, setActiveDay] = useState(null);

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
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted">
        Cargando experiencia desde PostgreSQL…
      </div>
    );
  }

  if (error && !travelCase) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Caso no encontrado'}
        </p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
          <ArrowLeft className="h-4 w-4" /> Volver al inicio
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

  const daysMap = new Map();
  for (const act of latestItinerary?.activities || []) {
    if (!daysMap.has(act.dayNumber)) daysMap.set(act.dayNumber, []);
    daysMap.get(act.dayNumber).push(act);
  }
  const dayNumbers = [...daysMap.keys()];
  const visibleDays = activeDay && daysMap.has(activeDay) ? [activeDay] : dayNumbers;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Cabecera compacta del caso */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-black/8 bg-white p-6 shadow-2xs">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-pine hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Mis itinerarios
            </Link>
            <span className="text-xs text-muted">·</span>
            <span className="text-xs text-muted">
              {new Date(travelCase.createdAt).toLocaleString('es-CO')}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                STATUS_STYLES[travelCase.status] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {travelCase.status}
            </span>
          </div>

          <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">
            {latestItinerary?.title || 'Experiencia turística personalizada'}
          </h1>
          <p className="text-sm text-muted">{travelCase.queryText}</p>

          {/* Metadatos horizontales */}
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 font-medium text-ink">
              <Wallet className="h-3.5 w-3.5 text-pine" />
              {travelCase.budgetCop != null
                ? `$${travelCase.budgetCop.toLocaleString('es-CO')} COP`
                : 'Presupuesto abierto'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 font-medium text-ink">
              <Calendar className="h-3.5 w-3.5 text-pine" />
              {travelCase.durationDays ? `${travelCase.durationDays} día(s)` : 'Duración abierta'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 font-medium text-ink">
              <MapPin className="h-3.5 w-3.5 text-pine" />
              {travelCase.originLabel || (hasOrigin ? `${travelCase.originLat}, ${travelCase.originLon}` : 'Sin origen')}
            </span>
            {structured?.tipo_experiencia && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-soft px-3 py-1 font-semibold text-forest">
                <Sparkles className="h-3.5 w-3.5 text-pine" />
                {structured.tipo_experiencia}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {deleting ? 'Eliminando…' : 'Eliminar'}
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {/* Análisis multimodal, contradicciones o aclaraciones pendientes */}
      {structured && (structured.analisis_imagen || structured.contradicciones?.length > 0 || structured.aclaraciones?.length > 0) && (
        <section className="grid gap-4 lg:grid-cols-2">
          {structured.analisis_imagen && (
            <div className="rounded-2xl border border-black/8 bg-white p-5 shadow-2xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-pine">
                Interpretación visual de tu foto
              </span>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{structured.analisis_imagen}</p>
            </div>
          )}

          {(structured.contradicciones?.length > 0 || structured.aclaraciones?.length > 0) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3 lg:col-span-2">
              {structured.contradicciones?.length > 0 && (
                <div className="text-sm text-amber-900">
                  <strong className="flex items-center gap-1.5 text-xs uppercase">
                    <AlertTriangle className="h-4 w-4" /> Contradicciones detectadas
                  </strong>
                  <ul className="mt-1 list-disc pl-5 space-y-1">
                    {structured.contradicciones.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}

              {structured.aclaraciones?.length > 0 && (
                <div className="text-sm text-ink space-y-3">
                  <strong className="block text-xs uppercase text-forest">Aclaraciones necesarias</strong>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {structured.aclaraciones.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>

                  {travelCase.status === 'NEEDS_CLARIFICATION' && (
                    <form onSubmit={handleReanalyze} className="grid gap-3 border-t border-amber-200 pt-3 sm:grid-cols-4">
                      <input
                        type="text"
                        value={clarificationText}
                        onChange={(e) => setClarificationText(e.target.value)}
                        placeholder="Escribe aquí tu aclaración…"
                        className="sm:col-span-2 rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-ink"
                      />
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={clarifyBudget}
                        onChange={(e) => setClarifyBudget(e.target.value)}
                        placeholder="Presupuesto COP"
                        className="rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-ink"
                      />
                      <button
                        type="submit"
                        disabled={reanalyzing || (!clarificationText.trim() && clarifyBudget === '')}
                        className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white transition hover:bg-pine disabled:opacity-50"
                      >
                        {reanalyzing ? 'Procesando…' : 'Reanalizar y planear'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* SECCIÓN 2 COLUMNAS: IZQUIERDA DESTINOS / DERECHA MAPA LEAFLET */}
      {(recommendations.length > 0 || origin) && (
        <section className="grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">
                Destinos recomendados ({recommendations.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-pine">
                <Compass className="h-3.5 w-3.5" /> Investigador IA
              </span>
            </div>

            <div className="space-y-4">
              {recommendations.map((rec) => (
                <article
                  key={rec.id}
                  className="rounded-2xl border border-black/8 bg-white p-5 shadow-2xs transition hover:border-pine/40 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">{rec.destinationName}</h3>
                      <p className="text-xs text-muted">{rec.locationLabel}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-pine-soft px-2.5 py-0.5 text-[11px] font-semibold text-forest">
                      {rec.verificationLevel}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-ink/90">{rec.description}</p>
                  <p className="mt-2 text-xs text-muted">
                    <strong className="text-ink">Por qué encaja:</strong> {rec.reason}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 font-medium text-ink">
                      <Route className="h-3 w-3 text-pine" />
                      {rec.distanceKm != null ? `${rec.distanceKm} km` : 'N/D'} · {DISTANCE_LABELS[rec.distanceType]}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 font-medium text-ink">
                      <Wallet className="h-3 w-3 text-pine" />
                      {rec.estimatedBudgetCop != null
                        ? `~$${rec.estimatedBudgetCop.toLocaleString('es-CO')} COP (est.)`
                        : 'Presupuesto N/D'}
                    </span>
                  </div>

                  {rec.sourceReferences?.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-2.5">
                      <BookOpen className="h-3 w-3 text-muted" />
                      {rec.sourceReferences.map((s) => (
                        <span key={s.id} className="rounded bg-canvas px-2 py-0.5 text-[10px] font-medium text-muted">
                          {s.sourceTitle}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="lg:sticky lg:top-20 lg:col-span-7 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Mapa interactivo y rutas</h2>
              <span className="text-xs text-muted">OpenStreetMap · {pois.length} POIs</span>
            </div>
            <MapView origin={origin} destinations={destinations} pois={pois} routes={routes} height="480px" />
          </div>
        </section>
      )}

      {/* ITINERARIO PERSONALIZADO POR DÍAS */}
      {latestItinerary && (
        <section className="rounded-3xl border border-black/8 bg-white p-6 shadow-2xs sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/5 pb-5">
            <div className="space-y-1">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  latestItinerary.status === 'SAVED'
                    ? 'bg-pine-soft text-forest'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {latestItinerary.status === 'SAVED' ? 'Itinerario guardado en PostgreSQL' : 'Borrador listo para confirmar'}
              </span>
              <h2 className="font-display text-2xl font-bold text-ink">{latestItinerary.title}</h2>
              <p className="max-w-3xl text-sm text-muted">{latestItinerary.summary}</p>
            </div>

            <div className="flex flex-col items-end gap-2">
              {latestItinerary.status === 'DRAFT' && (
                <button
                  type="button"
                  onClick={() => handleConfirmItinerary(latestItinerary)}
                  disabled={confirmingId === latestItinerary.id}
                  className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-pine disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4 text-amber-warm" />
                  {confirmingId === latestItinerary.id ? 'Guardando…' : 'Confirmar y guardar itinerario'}
                </button>
              )}
              {latestItinerary.estimatedTotalCop != null && (
                <span className="text-xs font-medium text-ink">
                  Total estimado: <strong>${latestItinerary.estimatedTotalCop.toLocaleString('es-CO')} COP</strong>
                </span>
              )}
            </div>
          </div>

          {Array.isArray(latestItinerary.warnings) && latestItinerary.warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
              <strong>Advertencias:</strong> {latestItinerary.warnings.join(' · ')}
            </div>
          )}

          {/* Filtro por días */}
          {dayNumbers.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveDay(null)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeDay === null ? 'bg-forest text-white' : 'bg-canvas text-ink hover:bg-pine-soft'
                }`}
              >
                Todos los días
              </button>
              {dayNumbers.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDay(d)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeDay === d ? 'bg-forest text-white' : 'bg-canvas text-ink hover:bg-pine-soft'
                  }`}
                >
                  Día {d}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {visibleDays.map((dayNum) => (
              <div key={dayNum} className="rounded-2xl border border-black/8 bg-canvas/60 p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-forest">Día {dayNum}</h3>
                <ul className="space-y-3">
                  {daysMap.get(dayNum).map((act) => (
                    <li key={act.id} className="rounded-xl border border-black/5 bg-white p-4 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-pine">
                          <Clock className="h-3.5 w-3.5" /> {act.timeSlot}
                        </span>
                        {act.estimatedCostCop != null && (
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink">
                            ~${act.estimatedCostCop.toLocaleString('es-CO')} COP
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-ink">{act.title}</h4>
                      <p className="text-xs font-medium text-muted">{act.placeName}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/85">{act.description}</p>
                      {act.sourceLabel && (
                        <p className="mt-2 text-[10px] text-muted">Fuente: {act.sourceLabel}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ASISTENTE CONVERSACIONAL IA */}
      <CaseChat
        key={travelCase.id}
        caseId={travelCase.id}
        initialMessages={travelCase.conversation?.messages || []}
      />

      {/* TRAZABILIDAD DE AGENTES Y HERRAMIENTAS */}
      {travelCase.agentExecutions?.length > 0 && (
        <details className="rounded-2xl border border-black/8 bg-white p-5 shadow-2xs">
          <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted">
            <span className="inline-flex items-center gap-2">
              <Activity className="h-4 w-4 text-pine" />
              Trazabilidad de agentes y herramientas ({travelCase.agentExecutions.length} pasos)
            </span>
            <span className="text-pine">Ver detalles</span>
          </summary>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {travelCase.agentExecutions.map((ex) => (
              <li key={ex.id} className="rounded-xl border border-black/5 bg-canvas p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between font-semibold text-ink">
                  <span>#{ex.stepOrder} · {ex.agentName}</span>
                  <span className="text-pine">{ex.status}</span>
                </div>
                {ex.durationMs != null && <p className="text-[11px] text-muted">Duración: {ex.durationMs} ms</p>}
                {ex.toolExecutions?.length > 0 && (
                  <ul className="space-y-1 border-t border-black/5 pt-2 text-[11px] text-muted">
                    {ex.toolExecutions.map((t) => (
                      <li key={t.id} className="flex justify-between">
                        <span>{t.toolName}</span>
                        <span>{t.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
