import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Plus, Trash2, Wallet, BookmarkCheck } from 'lucide-react';
import { api } from '../services/api.js';

const STATUS_BADGE = {
  COMPLETED: 'bg-pine-soft text-forest',
  NEEDS_CLARIFICATION: 'bg-sky-50 text-sky-800',
  OUT_OF_SCOPE: 'bg-slate-100 text-slate-700',
  FAILED: 'bg-red-50 text-red-700',
  PENDING: 'bg-amber-50 text-amber-800',
};

export default function HistoryPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCases(await api.listCases());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(id) {
    if (!window.confirm('¿Eliminar este viaje de tu historial?')) return;
    try {
      await api.deleteCase(id);
      setCases((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pine">
            <BookmarkCheck className="h-3.5 w-3.5" /> Persistencia en PostgreSQL
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
            Mis itinerarios y experiencias
          </h1>
          <p className="text-sm text-muted">
            Consulta tus viajes planeados, rutas guardadas e historial de conversaciones.
          </p>
        </div>

        <Link
          to="/#planificador"
          className="inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pine"
        >
          <Plus className="h-4 w-4" /> Nuevo viaje
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-muted">Consultando PostgreSQL…</div>
      ) : cases.length === 0 ? (
        <div className="rounded-3xl border border-black/8 bg-white p-12 text-center shadow-2xs">
          <p className="font-display text-lg font-bold text-ink">Aún no tienes viajes guardados</p>
          <p className="mt-1 text-sm text-muted">
            Crea tu primera experiencia desde el planificador inteligente.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-pine"
          >
            Planear mi primer viaje <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((c) => (
            <article
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-black/8 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-pine/30 hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE[c.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {c.status}
                  </span>
                  <span className="text-[11px] text-muted">
                    {new Date(c.createdAt).toLocaleDateString('es-CO')}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-ink line-clamp-2">
                    {c.experienceType || 'Experiencia de viaje'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted line-clamp-3">
                    {c.queryText}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-ink">
                  {c.durationDays && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1">
                      <Calendar className="h-3 w-3 text-pine" /> {c.durationDays} día(s)
                    </span>
                  )}
                  {c.budgetCop != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1">
                      <Wallet className="h-3 w-3 text-pine" /> ${c.budgetCop.toLocaleString('es-CO')}
                    </span>
                  )}
                  {c.originLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1">
                      <MapPin className="h-3 w-3 text-pine" /> {c.originLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-black/5 pt-4">
                <Link
                  to={`/cases/${c.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-pine"
                >
                  Consultar detalles <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-red-600"
                  aria-label="Eliminar experiencia"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
