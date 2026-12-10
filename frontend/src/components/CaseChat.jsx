import { Fragment, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import BotAvatar from './BotAvatar.jsx';

const SUGGESTED_QUESTIONS = [
  '¿Cuál es el destino más económico?',
  '¿Qué puedo visitar el segundo día?',
  '¿Qué sucede si aumento mi presupuesto?',
  '¿Puedes cambiar el orden de las actividades?',
  '¿Qué otro destino me recomiendas?',
];

/**
 * Renderiza Markdown básico (**negrita**, *cursiva* y listas "- ") en nodos React seguros (sin innerHTML).
 */
function renderInline(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedMessage({ content }) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[-*]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*]\s+/, ''));
    } else {
      flushList();
      if (trimmed) {
        blocks.push({ type: 'p', text: line });
      }
    }
  }
  flushList();

  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((b, i) =>
        b.type === 'list' ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.items.map((item, j) => (
              <li key={j}>{renderInline(item)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{renderInline(b.text)}</p>
        ),
      )}
    </div>
  );
}

export default function CaseChat({ caseId, initialMessages = [] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending]);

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
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Cabecera del chatbot con avatar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50 via-white to-sky-50 px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <BotAvatar size={46} className="drop-shadow-sm" />
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
              title="En línea"
            />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">ExploraBot · Asistente de viaje</h2>
            <p className="text-xs text-slate-500">
              Conectado a tu solicitud, itinerario, documentos RAG y memoria en PostgreSQL
            </p>
          </div>
        </div>
        <span className="rounded-full bg-brand-100 px-3 py-1 text-[11px] font-semibold text-brand-700">
          Chat contextual activo
        </span>
      </div>

      <div className="space-y-4 p-6">
        {/* Preguntas rápidas */}
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => send(q)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Ventana de mensajes */}
        <div
          ref={listRef}
          className="max-h-[26rem] space-y-4 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/80 p-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <BotAvatar size={56} className="opacity-90" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                ¡Hola! Soy ExploraBot, tu guía para este viaje.
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Pregúntame sobre costos, actividades por día, alternativas más económicas o pide ajustar el orden de tu itinerario.
              </p>
            </div>
          ) : (
            messages.map((m) =>
              m.role === 'USER' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-gradient-to-br from-brand-600 to-sky-brand px-4 py-3 text-sm text-white shadow-sm">
                    <p className="whitespace-pre-line">{m.content}</p>
                    {m.createdAt && (
                      <span className="mt-1 block text-right text-[10px] text-white/75">
                        {new Date(m.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2.5">
                  <BotAvatar size={34} className="mt-0.5" />
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm">
                    <FormattedMessage content={m.content} />
                    {m.sourceReferences?.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
                        <span className="text-[11px] font-medium text-slate-400">Fuentes:</span>
                        {[...new Set(m.sourceReferences.map((s) => s.sourceTitle))].map((title) => (
                          <span
                            key={title}
                            className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700"
                          >
                            {title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ),
            )
          )}

          {sending && (
            <div className="flex items-center gap-2.5">
              <BotAvatar size={34} />
              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-sm">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                  ExploraBot está consultando tu itinerario y documentos…
                </span>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700" role="alert">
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
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          <button
            type="submit"
            disabled={sending || input.trim().length < 2}
            className="rounded-xl bg-gradient-to-r from-brand-600 to-sky-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
          >
            {sending ? 'Enviando…' : 'Enviar'}
          </button>
        </form>
      </div>
    </section>
  );
}
