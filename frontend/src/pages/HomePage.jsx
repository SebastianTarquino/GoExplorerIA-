import StatusPanel from '../components/StatusPanel.jsx';
import TravelCaseForm from '../components/TravelCaseForm.jsx';
import BotAvatar from '../components/BotAvatar.jsx';

const CAPABILITIES = [
  {
    title: 'Análisis multimodal',
    text: 'Describe tu viaje y adjunta una foto: Gemini interpreta ambos para entender tu estilo.',
    icon: (
      <svg className="h-5 w-5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
    ),
  },
  {
    title: 'Conocimiento propio (RAG)',
    text: 'Respuestas respaldadas por guías turísticas PDF, TXT y CSV indexadas en PostgreSQL.',
    icon: (
      <svg className="h-5 w-5 text-sky-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    title: 'Mapas y rutas reales',
    text: 'Coordenadas, puntos de interés y distancias obtenidas de OpenStreetMap y OpenRouteService.',
    icon: (
      <svg className="h-5 w-5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    title: 'Agentes especializados',
    text: 'Analista, investigador y planificador coordinados por un orquestador con trazabilidad.',
    icon: (
      <svg className="h-5 w-5 text-sky-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="relative my-6 overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-sky-50 p-7 shadow-sm sm:p-11">
        <div className="grid items-center gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/90 px-3 py-1 text-xs font-semibold text-brand-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-brand-500" />
              IA Multimodal · RAG · OpenStreetMap
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
              Planea tu próximo viaje con{' '}
              <span className="bg-gradient-to-r from-brand-600 to-sky-brand bg-clip-text text-transparent">
                inteligencia artificial
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
              GoExplorerIA analiza lo que buscas, tu presupuesto, tu tiempo y tu ubicación para recomendarte destinos,
              actividades e itinerarios personalizados con fuentes verificables.
            </p>
          </div>

          {/* Tarjeta visual de ExploraBot */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-md backdrop-blur">
            <div className="flex items-center gap-3">
              <BotAvatar size={52} />
              <div>
                <p className="text-sm font-bold text-slate-900">ExploraBot</p>
                <p className="text-xs text-brand-700 font-medium">Tu copiloto de viaje</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <p className="rounded-lg bg-white p-2 shadow-2xs">
                “¿Buscas montaña, cultura o playa? Envíame tu idea o una foto y armamos el itinerario.”
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-medium text-brand-700">
                  3 Agentes
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-medium text-sky-800">
                  Mapas Leaflet
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                  Chat con memoria
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TravelCaseForm />

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITIES.map((c) => (
          <article
            key={c.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
          >
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
              {c.icon}
            </div>
            <h3 className="font-semibold text-slate-900">{c.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{c.text}</p>
          </article>
        ))}
      </section>

      <div className="mt-8">
        <StatusPanel />
      </div>
    </div>
  );
}
