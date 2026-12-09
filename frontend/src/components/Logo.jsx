export default function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f766e" />
          <stop offset="1" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#logo-g)" />
      <path d="M10 44 L24 26 L32 36 L40 24 L54 44 Z" fill="#ecfdf5" />
      <circle cx="44" cy="16" r="5" fill="#fbbf24" />
      <path d="M14 50 Q32 40 50 50" stroke="#fbbf24" strokeWidth="2.5" fill="none" strokeDasharray="3 3" />
    </svg>
  );
}
