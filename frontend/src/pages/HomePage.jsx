import { useState } from 'react';
import { ArrowRight, Compass, MapPin, Sparkles, Layers } from 'lucide-react';
import StatusPanel from '../components/StatusPanel.jsx';
import TravelCaseForm from '../components/TravelCaseForm.jsx';
import BotAvatar from '../components/BotAvatar.jsx';

// Ejemplos visuales curados de Colombia (marcados explícitamente como ejemplos)
const EXAMPLE_DESTINATIONS = [
  {
    name: 'Villa de Leyva',
    location: 'Boyacá, Colombia',
    category: 'Cultura e Historia',
    tag: 'Ejemplo destacado',
    image: '/images/dest-villa-leyva.jpg',
    description: 'Plaza Mayor empedrada, arquitectura colonial blanca y paisajes de montaña ideales para fin de semana.',
  },
  {
    name: 'Parque Nacional Tayrona',
    location: 'Magdalena, Colombia',
    category: 'Playa y Selva',
    tag: 'Ejemplo destacado',
    image: '/images/dest-tayrona.jpg',
    description: 'Bahías turquesas entre selva húmeda y senderos costeros frente a la Sierra Nevada.',
  },
  {
    name: 'Cartagena de Indias',
    location: 'Bolívar, Colombia',
    category: 'Patrimonio y Caribe',
    tag: 'Ejemplo destacado',
    image: '/images/dest-cartagena.jpg',
    description: 'Murallas históricas, balcones coloniales y acceso directo a las Islas del Rosario.',
  },
  {
    name: 'Laguna de Guatavita',
    location: 'Cundinamarca, Colombia',
    category: 'Ecoturismo',
    tag: 'Ejemplo destacado',
    image: '/images/dest-guatavita.jpg',
    description: 'Laguna sagrada de páramo andino rodeada de neblina y senderos interpretativos cerca de Bogotá.',
  },
];

export default function HomePage() {
  const [prefillDestination, setPrefillDestination] = useState('');

  function handleSelectExample(name) {
    setPrefillDestination(name);
    document.getElementById('planificador')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-6 sm:px-6 sm:py-8">
      {/* HERO EDITORIAL ASIMÉTRICO */}
      <section className="relative overflow-hidden rounded-3xl bg-forest text-white shadow-lg">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="relative z-10 flex flex-col justify-between p-8 sm:p-12 lg:col-span-7">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-pine-soft backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-warm" />
                IA Multimodal · RAG Documental · OpenStreetMap
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.25rem]">
                Tu próxima aventura{' '}
                <span className="text-amber-warm">comienza aquí</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
                Descubre destinos increíbles, crea itinerarios personalizados y encuentra experiencias únicas con el poder de la inteligencia artificial.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#planificador"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-warm px-6 py-3 text-sm font-bold text-ink shadow-sm transition hover:brightness-105"
                >
                  Planear mi viaje
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#destinos"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Explorar destinos
                </a>
              </div>
            </div>

            {/* Indicadores discretos de arquitectura real */}
            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs">
              <div>
                <span className="block font-display text-lg font-bold text-white">3 Agentes</span>
                <span className="text-white/70">Analista, Investigador y Planificador</span>
              </div>
              <div>
                <span className="block font-display text-lg font-bold text-white">25+ Destinos</span>
                <span className="text-white/70">Corpus RAG de 6 regiones</span>
              </div>
              <div>
                <span className="block font-display text-lg font-bold text-white">Mapas Reales</span>
                <span className="text-white/70">Rutas y POIs verificables</span>
              </div>
            </div>
          </div>

          {/* Fotografía panorámica derecha con tarjeta flotante de ExploraBot */}
          <div className="relative min-h-[280px] lg:col-span-5 lg:min-h-[460px]">
            <img
              src="/images/hero-colombia.jpg"
              alt="Paisaje del Valle de Cocora en Colombia"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest/80 via-forest/20 to-transparent lg:bg-gradient-to-r lg:from-forest lg:via-forest/25 lg:to-transparent" />

            <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-white/95 p-4 text-ink shadow-xl backdrop-blur-md">
              <div className="flex items-center gap-3">
                <BotAvatar size={42} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-forest">ExploraBot IA</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-pine">
                      <span className="h-1.5 w-1.5 rounded-full bg-pine" /> Activo
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    “Adjunta una foto o dime tu presupuesto y diseño tu ruta día por día.”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PANEL DE PLANIFICACIÓN INTELIGENTE (2 COLUMNAS) */}
      <section id="planificador" className="scroll-mt-20">
        <TravelCaseForm prefillDestination={prefillDestination} />
      </section>

      {/* DESTINOS DESTACADOS (EJEMPLOS VISUALES) */}
      <section id="destinos" className="scroll-mt-20 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pine">
              <Compass className="h-3.5 w-3.5" />
              Inspiración en Colombia
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
              Destinos destacados de ejemplo
            </h2>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Layers className="h-3.5 w-3.5 text-pine" />
            Ejemplos ilustrativos — usa el planificador para generar análisis y rutas verificadas por IA
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLE_DESTINATIONS.map((dest) => (
            <article
              key={dest.name}
              className="group flex flex-col overflow-hidden rounded-2xl border border-black/8 bg-white shadow-2xs transition duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-48 overflow-hidden bg-pine-soft">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-forest backdrop-blur-xs">
                  {dest.category}
                </span>
                <span className="absolute bottom-3 right-3 rounded-full bg-ink/75 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                  {dest.tag}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-1 text-xs font-medium text-muted">
                    <MapPin className="h-3.5 w-3.5 text-pine" />
                    {dest.location}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-ink">{dest.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{dest.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectExample(dest.name)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-pine/25 bg-pine-soft/60 px-3 py-2 text-xs font-semibold text-forest transition hover:bg-forest hover:text-white"
                >
                  Planear hacia aquí
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <StatusPanel />
    </div>
  );
}
