import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-black/5 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-forest">
            <Compass className="h-4 w-4 text-pine" />
            GoExplorerIA · Explora el mundo, la IA te guía
          </div>
          <p className="max-w-2xl text-xs text-muted">
            Plataforma informativa y de apoyo a la decisión. No procesa pagos ni reservas comerciales.
            Los presupuestos son estimaciones y las distancias distinguen su fuente geográfica (OpenStreetMap / OpenRouteService).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted">
          <Link to="/" className="hover:text-forest">Planificador</Link>
          <Link to="/history" className="hover:text-forest">Mis itinerarios</Link>
          <Link to="/documents" className="hover:text-forest">Base RAG</Link>
          <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-forest">
            API Docs (Swagger)
          </a>
        </div>
      </div>
    </footer>
  );
}
