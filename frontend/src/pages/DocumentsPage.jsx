export default function DocumentsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Documentos y conocimiento propio (RAG)</h1>
      <p className="text-sm text-slate-600">
        Aquí podrás cargar guías turísticas, datos de municipios y parques naturales en formato PDF, TXT o CSV
        para que el sistema los indexe en PostgreSQL y los cite en sus recomendaciones.
      </p>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Este módulo se habilitará en la <strong>Fase F</strong> (extracción de texto, fragmentación e indexación en PostgreSQL).
      </div>
    </div>
  );
}
