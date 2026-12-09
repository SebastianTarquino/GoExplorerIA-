import { useHealth } from '../hooks/useHealth.js';

const LABELS = {
  gemini: 'Gemini API',
  openRouteService: 'OpenRouteService',
  database: 'PostgreSQL (URL)',
  databaseConnected: 'PostgreSQL (Conexión)',
};

function Dot({ ok }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${ok ? 'bg-brand-500' : 'bg-amber-400'}`} />;
}

/** Panel con el estado REAL del backend (consulta /api/health). */
export default function StatusPanel() {
  const { data, error, loading, refresh } = useHealth();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Estado del sistema</h2>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
        >
          {loading ? 'Consultando…' : 'Actualizar'}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          API no disponible: {error}
        </p>
      )}

      {data && (
        <>
          <p className="mt-3 flex items-center gap-2 text-sm">
            <Dot ok /> API <strong>{data.status}</strong>
            <span className="text-slate-400">· v{data.version} · {data.environment}</span>
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {Object.entries(data.integrations).map(([key, ok]) => (
              <li key={key} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <Dot ok={ok} />
                <span>{LABELS[key] ?? key}</span>
                <span className="ml-auto text-xs text-slate-500">{ok ? 'configurado' : 'pendiente'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
