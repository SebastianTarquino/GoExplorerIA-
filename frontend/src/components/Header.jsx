import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Compass, Map, Sparkles, BookmarkCheck, Bot, Menu, X, FileText, UserCheck } from 'lucide-react';
import Logo from './Logo.jsx';
import { getSessionId } from '../services/session.js';

const navItemClass = ({ isActive }) =>
  `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
    isActive
      ? 'bg-pine-soft text-forest'
      : 'text-muted hover:bg-white hover:text-ink'
  }`;

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const sessionShort = getSessionId().slice(0, 6).toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <Logo size={36} />
          <div className="leading-tight">
            <span className="font-display block text-base font-extrabold tracking-tight text-forest">
              GoExplorer<span className="text-pine">IA</span>
            </span>
            <span className="block text-[11px] font-medium text-muted">
              Explora el mundo, la IA te guía
            </span>
          </div>
        </Link>

        {/* Navegación escritorio */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
          <NavLink to="/" end className={navItemClass}>
            <Compass className="h-4 w-4" />
            Inicio
          </NavLink>
          <a
            href={pathname === '/' ? '#destinos' : '/#destinos'}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted transition hover:bg-white hover:text-ink"
          >
            <Map className="h-4 w-4" />
            Explorar destinos
          </a>
          <a
            href={pathname === '/' ? '#planificador' : '/#planificador'}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted transition hover:bg-white hover:text-ink"
          >
            <Sparkles className="h-4 w-4" />
            Planificar viaje
          </a>
          <NavLink to="/history" className={navItemClass}>
            <BookmarkCheck className="h-4 w-4" />
            Mis itinerarios
          </NavLink>
          <NavLink to="/documents" className={navItemClass}>
            <FileText className="h-4 w-4" />
            Conocimiento RAG
          </NavLink>
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <span
            title="Sesión anónima persistente en PostgreSQL"
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-2xs"
          >
            <UserCheck className="h-3.5 w-3.5 text-pine" />
            Sesión #{sessionShort}
          </span>
          <a
            href={pathname === '/' ? '#planificador' : '/#planificador'}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-pine"
          >
            <Bot className="h-3.5 w-3.5" />
            Asistente IA
          </a>
        </div>

        {/* Botón menú móvil */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-ink lg:hidden"
          aria-label="Abrir menú"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Menú móvil */}
      {mobileOpen && (
        <div className="border-t border-black/5 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-2">
            <NavLink to="/" end className={navItemClass} onClick={() => setMobileOpen(false)}>
              <Compass className="h-4 w-4" /> Inicio
            </NavLink>
            <a
              href="/#destinos"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-muted hover:text-ink"
            >
              <Map className="h-4 w-4" /> Explorar destinos
            </a>
            <a
              href="/#planificador"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-muted hover:text-ink"
            >
              <Sparkles className="h-4 w-4" /> Planificar viaje
            </a>
            <NavLink to="/history" className={navItemClass} onClick={() => setMobileOpen(false)}>
              <BookmarkCheck className="h-4 w-4" /> Mis itinerarios
            </NavLink>
            <NavLink to="/documents" className={navItemClass} onClick={() => setMobileOpen(false)}>
              <FileText className="h-4 w-4" /> Conocimiento RAG
            </NavLink>
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3 text-xs text-muted">
            <span>Sesión #{sessionShort}</span>
            <span className="font-medium text-pine">Conectado a PostgreSQL</span>
          </div>
        </div>
      )}
    </header>
  );
}
