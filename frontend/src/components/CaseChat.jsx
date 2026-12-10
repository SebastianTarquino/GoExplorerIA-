import { Fragment, useEffect, useRef, useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { api } from '../services/api.js';
import BotAvatar from './BotAvatar.jsx';

const SUGGESTED_QUESTIONS = [
  '¿Cuál es el destino más económico?',
  '¿Qué puedo visitar el segundo día?',
  '¿Qué sucede si aumento mi presupuesto?',
  '¿Puedes cambiar el orden de las actividades?',
  '¿Qué otro destino me recomiendas?',
];

function renderInline(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-ink/80">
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
      if (trimmed) blocks.push({ type: 'p', text: line });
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

  return (
    <section className="overflow-hidden rounded-3xl border border-black/8 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-pine-soft/45 px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <BotAvatar size={46} />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-pine" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-forest">
              ExploraBot · Asistente contextual de viaje
            </h2>
            <p className="text-xs text-muted">
              Conectado a tu itinerario, documentos RAG y memoria persistente en PostgreSQL
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-forest shadow-2xs">
          <Sparkles className="h-3 w-3 text-pine" /> Memoria activa
        </span>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Panel lateral izquierdo: sugerencias */}
        <aside className="border-b border-black/5 bg-canvas/70 p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Preguntas sugeridas
          </p>
          <div className="mt-3 flex flex-wrap gap-2 lg:flex-col">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => send(q)}
                className="rounded-xl border border-black/8 bg-white px-3.5 py-2 text-left text-xs font-medium text-ink transition hover:border-pine hover:bg-pine-soft hover:text-forest disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </aside>

        {/* Conversación derecha */}
        <div className="flex flex-col p-5 lg:col-span-8">
          <div
            ref={listRef}
            className="h-[24rem] space-y-4 overflow-y-auto rounded-2xl border border-black/5 bg-canvas/60 p-4"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <BotAvatar size={54} />
                <p className="mt-3 font-display text-sm font-bold text-ink">
                  ¡Hola! Soy ExploraBot
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted">
                  Elige una pregunta sugerida a la izquierda o escribe cualquier ajuste para tu itinerario.
                </p>
              </div>
            ) : (
              messages.map((m) =>
                m.role === 'USER' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-forest px-4 py-3 text-sm text-white shadow-2xs">
                      <p className="whitespace-pre-line">{m.content}</p>
                      {m.createdAt && (
                        <span className="mt-1 block text-right text-[10px] text-white/70">
                          {new Date(m.createdAt).toLocaleTimeString('es-CO', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex items-start gap-2.5">
                    <BotAvatar size={34} className="mt-0.5" />
                    <div className="max-w-[86%] rounded-2xl rounded-tl-sm border border-black/8 bg-white px-4 py-3 text-sm text-ink shadow-2xs">
                      <FormattedMessage content={m.content} />
                      {m.sourceReferences?.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/5 pt-2">
                          <span className="text-[11px] font-medium text-muted">Fuentes:</span>
                          {[...new Set(m.sourceReferences.map((s) => s.sourceTitle))].map((title) => (
                            <span
                              key={title}
                              className="rounded-md bg-pine-soft px-2 py-0.5 text-[11px] font-medium text-forest"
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
                <div className="rounded-2xl rounded-tl-sm border border-black/8 bg-white px-4 py-2.5 text-xs text-muted shadow-2xs">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-pine" />
                    ExploraBot está analizando tu viaje…
                  </span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700" role="alert">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              minLength={2}
              maxLength={1500}
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Pregunta sobre costos, días, alternativas o ajustes…"
              className="flex-1 rounded-full border border-black/12 bg-white px-4 py-2.5 text-sm text-ink transition focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pine disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Enviar
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
