import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';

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
    if (!window.confirm('¿Eliminar este caso?')) return;
    try {
      await api.deleteCase(id);
      setCases((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Historial de experiencias</h1>
          <p className="text-sm text-slate-500">Casos guardados en PostgreSQL para tu sesión actual.</p>
        </div>
        <Link
          to="/"
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + Nueva experiencia
        </Link>
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-slate-500">Consultando base de datos…</p>
      ) : cases.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-600">Aún no tienes experiencias registradas en esta sesión.</p>
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
            Crear la primera experiencia →
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {cases.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {c.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(c.createdAt).toLocaleString('es-CO')}
                  </span>
                </div>
                <Link
                  to={`/cases/${c.id}`}
                  className="mt-1.5 block truncate font-medium text-slate-900 hover:text-brand-700"
                >
                  {c.queryText}
                </Link>
                <p className="mt-1 text-xs text-slate-500">
                  {c.budgetCop != null ? `$${c.budgetCop.toLocaleString('es-CO')} COP · ` : ''}
                  {c.durationDays ? `${c.durationDays} día(s)` : 'Duración abierta'}
                  {c.originLabel ? ` · Origen: ${c.originLabel}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/cases/${c.id}`}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-brand-500 hover:text-brand-700"
                >
                  Ver detalle
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
