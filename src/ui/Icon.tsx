// Small line icons drawn for this app.
const PATHS: Record<string, string> = {
  play: "M7 4.5v15l12-7.5z",
  puzzles: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  analysis: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  games: "M5 6h14M5 12h14M5 18h9",
  board: "M4 4h16v16H4zM4 12h16M12 4v16",
  settings: "M4 7h10m4 0h2M4 17h2m4 0h10M16 5v4M8 15v4",
  back: "M15 5l-7 7 7 7",
  flip: "M7 4v16m0 0l-3-3m3 3l3-3M17 20V4m0 0l-3 3m3-3l3 3",
};

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? ""} />
    </svg>
  );
}
