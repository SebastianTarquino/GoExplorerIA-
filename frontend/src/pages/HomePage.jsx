import StatusPanel from '../components/StatusPanel.jsx';
import TravelCaseForm from '../components/TravelCaseForm.jsx';

const CAPABILITIES = [
  { title: 'Análisis multimodal', text: 'Describe tu viaje y adjunta una foto: la IA interpreta ambos.' },
  { title: 'Conocimiento propio (RAG)', text: 'Respuestas apoyadas en guías y documentos turísticos citados.' },
  { title: 'Mapas y rutas reales', text: 'Distancias y rutas obtenidas de OpenStreetMap y OpenRouteService.' },
  { title: 'Agentes especializados', text: 'Analista, investigador y planificador coordinados por un orquestador.' },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="py-10 sm:py-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Turismo inteligente</p>
        <h1 className="mt-2 max-w-3xl text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
          Planea tu próximo viaje con{' '}
          <span className="bg-gradient-to-r from-brand-600 to-sky-brand bg-clip-text text-transparent">
            inteligencia artificial
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          GoExplorerIA analiza lo que buscas, tu presupuesto, tu tiempo y tu ubicación para recomendarte destinos,
          actividades e itinerarios con fuentes verificables.
        </p>
      </section>

      <TravelCaseForm />

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITIES.map((c) => (
          <article key={c.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
