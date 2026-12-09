import { Link, NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-brand-700'
  }`;

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
          <div className="leading-tight">
            <span className="block text-lg font-bold text-slate-900">
              GoExplorer<span className="text-brand-600">IA</span>
            </span>
            <span className="block text-xs text-slate-500">Planea tu viaje</span>
          </div>
        </Link>
        <nav className="flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>Inicio</NavLink>
          <NavLink to="/history" className={linkClass}>Historial</NavLink>
          <NavLink to="/documents" className={linkClass}>Documentos</NavLink>
        </nav>
      </div>
    </header>
  );
}
