import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-slate-900">Página no encontrada</h1>
      <p className="mt-2 text-slate-600">La ruta que buscas no existe.</p>
      <Link to="/" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
        Volver al inicio
      </Link>
    </div>
  );
}
