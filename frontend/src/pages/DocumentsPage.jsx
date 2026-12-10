import { useCallback, useEffect, useState } from 'react';
import { BookOpen, FileText, Search, Trash2, UploadCloud } from 'lucide-react';
import { api } from '../services/api.js';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('destinations');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pine">
          <BookOpen className="h-3.5 w-3.5" /> Retrieval Augmented Generation
        </span>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
          Base de conocimiento turístico (RAG)
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Carga guías en PDF, TXT o CSV (máx. 4 MB). Su contenido se fragmenta e indexa en PostgreSQL para respaldar las recomendaciones de los agentes.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {uploadMsg && (
        <div className="rounded-2xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-forest">
          {uploadMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleUpload} className="rounded-3xl border border-black/8 bg-white p-6 shadow-2xs space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <UploadCloud className="h-4 w-4 text-pine" /> Subir nuevo documento
          </h2>

          <div>
            <label htmlFor="docCategory" className="block text-xs font-semibold uppercase tracking-wide text-muted">
              Categoría
            </label>
            <select
              id="docCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-canvas px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="destinations">Destinos</option>
              <option value="guides">Guías de viaje</option>
              <option value="datasets">Datasets (CSV)</option>
              <option value="general">General</option>
            </select>
          </div>

          <div>
            <label htmlFor="docFile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
              Archivo (PDF, TXT o CSV)
            </label>
            <input
              id="docFile"
              type="file"
              required
              accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1.5 block w-full text-xs text-muted file:mr-3 file:rounded-full file:border-0 file:bg-pine-soft file:px-4 file:py-2 file:text-xs file:font-semibold file:text-forest hover:file:bg-pine/20"
            />
          </div>

          <button
            type="submit"
            disabled={!file || uploading}
            className="w-full rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pine disabled:opacity-50"
          >
            {uploading ? 'Extrayendo e indexando…' : 'Cargar e indexar documento'}
          </button>
        </form>

        <form onSubmit={handleSearch} className="rounded-3xl border border-black/8 bg-white p-6 shadow-2xs space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Search className="h-4 w-4 text-pine" /> Consultar fragmentos (knowledge_search)
          </h2>
          <p className="text-xs text-muted">
            Búsqueda léxica en español (tsvector + pg_trgm) directamente sobre los documentos en PostgreSQL.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              required
              minLength={2}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej. Villa de Leyva, Tayrona o ballenas Pacífico…"
              className="flex-1 rounded-full border border-black/12 bg-canvas px-4 py-2.5 text-sm text-ink focus:border-pine focus:outline-none"
            />
            <button
              type="submit"
              disabled={searching || query.trim().length < 2}
              className="rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pine disabled:opacity-50"
            >
              {searching ? 'Buscando…' : 'Buscar'}
            </button>
          </div>

          {searchResult && (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-muted">
                {searchResult.totalFound} fragmento(s) recuperado(s)
                {searchResult.warning ? ` · ${searchResult.warning}` : ''}
              </p>
              <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {searchResult.fragments.map((f) => (
                  <li key={f.chunkId} className="rounded-2xl border border-black/5 bg-canvas p-3.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-forest">
                      <span>{f.documentName} · frag. #{f.chunkIndex + 1}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-pine">
                        Score: {f.score}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line leading-relaxed text-ink/85">{f.content}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </div>

      <section className="rounded-3xl border border-black/8 bg-white p-6 shadow-2xs">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
          <FileText className="h-4 w-4 text-pine" /> Documentos indexados ({documents.length})
        </h2>

        {loading ? (
          <p className="mt-4 text-sm text-muted">Cargando documentos…</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs uppercase text-muted">
                  <th className="py-2.5 pr-4">Archivo</th>
                  <th className="py-2.5 pr-4">Categoría</th>
                  <th className="py-2.5 pr-4">Fragmentos</th>
                  <th className="py-2.5 pr-4">Estado</th>
                  <th className="py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td className="py-3 pr-4 font-medium text-ink">{doc.filename}</td>
                    <td className="py-3 pr-4 text-xs text-muted">{doc.category || 'general'}</td>
                    <td className="py-3 pr-4 text-xs text-muted">{doc.chunkCount}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-pine-soft px-2.5 py-0.5 text-xs font-semibold text-forest">
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {doc.ownedByCurrentSession ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Eliminar
                        </button>
                      ) : (
                        <span className="text-xs text-muted">Corpus base</span>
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
