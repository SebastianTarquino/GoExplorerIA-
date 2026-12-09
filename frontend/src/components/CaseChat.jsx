import { useState } from 'react';
import { api } from '../services/api.js';

const SUGGESTED_QUESTIONS = [
  '¿Cuál es el destino más económico?',
  '¿Qué puedo visitar el segundo día?',
  '¿Qué sucede si aumento mi presupuesto?',
  '¿Puedes cambiar el orden de las actividades?',
  '¿Qué otro destino me recomiendas?',
];

export default function CaseChat({ caseId, initialMessages = [] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send(text) {
    const clean = text.trim();
    if (clean.length < 2 || sending) return;
    setError('');
    setSending(true);
    try {
      const { userMessage, assistantMessage } = await api.sendChatMessage(caseId, clean);
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setInput('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    send(input);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Asistente contextual del viaje
        </h2>
        <p className="text-xs text-slate-500">
          La conversación se guarda en PostgreSQL y recuerda tu solicitud, destinos, itinerario y documentos.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => send(q)}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-brand-500 hover:text-brand-700 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
        {messages.length === 0 ? (
          <p className="text-center text-xs text-slate-400">
            Haz una pregunta sobre este viaje o selecciona una sugerencia arriba.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-4 py-3 text-sm ${
                m.role === 'USER'
                  ? 'ml-auto max-w-[85%] bg-brand-600 text-white'
                  : 'mr-auto max-w-[90%] border border-slate-200 bg-white text-slate-800'
              }`}
            >
              <p className="whitespace-pre-line">{m.content}</p>
              {m.role === 'ASSISTANT' && m.sourceReferences?.length > 0 && (
                <p className="mt-2 border-t border-slate-100 pt-1.5 text-[11px] text-slate-400">
                  Fuentes consultadas: {[...new Set(m.sourceReferences.map((s) => s.sourceTitle))].join(' · ')}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          minLength={2}
          maxLength={1500}
          required
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          placeholder="Pregunta sobre costos, días, alternativas o ajustes…"
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || input.trim().length < 2}
          className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {sending ? 'Respondiendo…' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}
