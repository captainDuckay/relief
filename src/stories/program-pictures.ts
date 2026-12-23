const picture = (drawing: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">${drawing}</svg>`,
  )}`;

/** Icons in the style other programs use: colour, gradients and smooth curves. None belongs to a real program. */
export const PROGRAM_PICTURES = {
  browser: picture(`
    <defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs>
    <circle cx="48" cy="48" r="42" fill="url(#a)"/>
    <path d="M66 30 54 54 30 66 42 42Z" fill="#fff"/><path d="M66 30 54 54 42 42Z" fill="#f43f5e"/>`),
  terminal: picture(`
    <rect x="6" y="12" width="84" height="72" rx="12" fill="#1f2937"/>
    <path d="m22 34 14 13-14 13" fill="none" stroke="#4ade80" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M46 62h24" stroke="#e5e7eb" stroke-width="7" stroke-linecap="round"/>`),
  writer: picture(`
    <path d="M20 6h40l18 18v66H20Z" fill="#f8fafc"/><path d="M60 6v18h18Z" fill="#94a3b8"/>
    <path d="M30 40h38M30 52h38M30 64h26" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>`),
  music: picture(`
    <rect x="6" y="6" width="84" height="84" rx="20" fill="#f97316"/>
    <path d="M38 66V30l30-6v36" fill="none" stroke="#fff" stroke-width="6"/>
    <circle cx="31" cy="66" r="9" fill="#fff"/><circle cx="61" cy="60" r="9" fill="#fff"/>`),
  photos: picture(`
    <rect x="6" y="14" width="84" height="68" rx="12" fill="#a7f3d0"/>
    <circle cx="66" cy="34" r="8" fill="#fbbf24"/><path d="M6 72 34 42l20 22 12-12 24 24v-2a8 8 0 0 1-8 8H14a8 8 0 0 1-8-10Z" fill="#059669"/>`),
} as const;
