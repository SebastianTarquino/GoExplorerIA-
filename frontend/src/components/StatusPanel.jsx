import { RefreshCw } from 'lucide-react';
import { useHealth } from '../hooks/useHealth.js';

const LABELS = {
  gemini: 'Gemini IA',
  openRouteService: 'OpenRouteService',
  database: 'PostgreSQL',
  databaseConnected: 'Conexión BD',
};

export default function StatusPanel() {
  const { data, error, loading, refresh } = useHealth();

  return (
    <section className="rounded-2xl border border-black/8 bg-white px-5 py-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Estado del sistema
          </span>

          {error && (
            <span className="text-xs font-medium text-red-600">API no disponible: {error}</span>
          )}

          {data && (
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(data.integrations).map(([key, ok]) => (
                <span
                  key={key}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    ok ? 'bg-pine-soft text-forest' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-pine' : 'bg-amber-500'}`} />
                  {LABELS[key] ?? key}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1 text-xs font-medium text-muted transition hover:border-pine hover:text-forest disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Verificando…' : 'Actualizar'}
        </button>
      </div>
    </section>
  );
}
