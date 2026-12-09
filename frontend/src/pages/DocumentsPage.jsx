import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Carga de documentos
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('destinations');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  // Prueba RAG
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDocuments(await api.listDocuments());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file || uploading) return;
    setError('');
    setUploadMsg('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', category);
      const res = await api.uploadDocument(fd);
      setUploadMsg(res.message);
      setFile(null);
      e.target.reset();
      await loadDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Eliminar este documento de la base de conocimiento?')) return;
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (query.trim().length < 2 || searching) return;
    setError('');
    setSearching(true);
    try {
      setSearchResult(await api.searchDocuments({ query: query.trim(), limit: 5 }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Documentos y conocimiento propio (RAG)</h1>
        <p className="mt-1 text-sm text-slate-600">
          Carga guías turísticas, datos de municipios o parques naturales en formato PDF, TXT o CSV (máx. 4 MB).
          El contenido se extrae, fragmenta e indexa en PostgreSQL para respaldar las recomendaciones.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {uploadMsg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{uploadMsg}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleUpload} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Subir nuevo documento
          </h2>

          <div>
            <label htmlFor="docCategory" className="block text-xs font-medium text-slate-700">
              Categoría
            </label>
            <select
              id="docCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="destinations">Destinos</option>
              <option value="guides">Guías de viaje</option>
              <option value="datasets">Datasets (CSV)</option>
              <option value="general">General</option>
            </select>
          </div>

          <div>
            <label htmlFor="docFile" className="block text-xs font-medium text-slate-700">
              Archivo (PDF, TXT o CSV)
            </label>
            <input
              id="docFile"
              type="file"
              required
              accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 py-2 file:text-xs file:font-medium file:text-brand-700 hover:file:bg-brand-100"
            />
          </div>

          <button
            type="submit"
            disabled={!file || uploading}
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {uploading ? 'Extrayendo e indexando…' : 'Cargar e indexar documento'}
          </button>
        </form>

        <form onSubmit={handleSearch} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Probar recuperación RAG (knowledge_search)
          </h2>
          <p className="text-xs text-slate-500">
            Consulta los fragmentos indexados usando búsqueda en español y similitud léxica en PostgreSQL.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              required
              minLength={2}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej. Laguna de Guatavita presupuesto o Villa de Leyva"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={searching || query.trim().length < 2}
              className="rounded-xl bg-sky-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {searching ? 'Buscando…' : 'Buscar'}
            </button>
          </div>

          {searchResult && (
            <div className="space-y-2 pt-2">
              <p className="text-xs text-slate-500">
                {searchResult.totalFound} fragmento(s) recuperado(s)
                {searchResult.warning ? ` · ${searchResult.warning}` : ''}
              </p>
              <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {searchResult.fragments.map((f) => (
                  <li key={f.chunkId} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-brand-700">
                      <span>{f.documentName} (frag. #{f.chunkIndex + 1})</span>
                      <span>Score: {f.score}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{f.content}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Documentos indexados ({documents.length})
        </h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Cargando documentos…</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Archivo</th>
                  <th className="py-2 pr-4">Categoría</th>
                  <th className="py-2 pr-4">Fragmentos</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{doc.filename}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{doc.category || 'general'}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{doc.chunkCount}</td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {doc.ownedByCurrentSession ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Eliminar
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Corpus base</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
