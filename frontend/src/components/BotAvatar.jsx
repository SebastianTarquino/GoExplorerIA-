/**
 * Avatar vectorial del asistente turístico ExploraBot.
 * Combina una brújula/montaña con un visor inteligente en la paleta de GoExplorerIA.
 */
export default function BotAvatar({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bot-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="bot-visor" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {/* Fondo circular */}
      <circle cx="32" cy="32" r="30" fill="url(#bot-bg)" />
      <circle cx="32" cy="32" r="28" fill="none" stroke="#99f6e4" strokeOpacity="0.35" strokeWidth="1.5" />

      {/* Antena / pin de brújula */}
      <line x1="32" y1="8" x2="32" y2="15" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="7" r="3" fill="#fbbf24" />

      {/* Cabeza del asistente */}
      <rect x="14" y="16" width="36" height="28" rx="12" fill="#f0fdfa" />

      {/* Visor */}
      <rect x="19" y="22" width="26" height="12" rx="6" fill="url(#bot-visor)" />

      {/* Ojos expresivos */}
      <circle cx="26.5" cy="28" r="2.6" fill="#34d399" />
      <circle cx="37.5" cy="28" r="2.6" fill="#38bdf8" />
      <circle cx="27.3" cy="27.2" r="0.8" fill="#ffffff" />
      <circle cx="38.3" cy="27.2" r="0.8" fill="#ffffff" />

      {/* Sonrisa sutil */}
      <path d="M27 38 Q32 41.5 37 38" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" fill="none" />

      {/* Pañoleta / detalle viajero */}
      <path d="M20 46 Q32 52 44 46 L40 53 Q32 56 24 53 Z" fill="#fbbf24" />
    </svg>
  );
}
