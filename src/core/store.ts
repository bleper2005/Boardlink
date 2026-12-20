// App-wide state that is not tied to one game: settings, saved games, navigation.
// Views re-render through `refresh()`; `hooks` run first so derived state is up to date.

export type Page = "play" | "puzzles" | "analysis" | "games" | "board" | "settings";

export interface Settings {
  sound: boolean;
  speak: boolean;
  engine: string;
  level: number;
  color: "w" | "b" | "r";
  lastBoard: { address: string; name: string; driver: string } | null;
  autoConnect: boolean;
  puzzleRating: number;
  theme: "system" | "light" | "dark";
  boardTheme: "green" | "brown" | "slate";
  pieceSet: "cburnett" | "chessnut";
  /** Clock for local games: "" for none, else "minutes+increment". */
  clock: string;
  /** Milliseconds a position must hold still before it counts as a move. */
  moveDelay: number;
}

/** Stored data that cannot be read (a half-written file, an older format) must not stop the app. */
export function stored<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v == null) return fallback;
    return Array.isArray(fallback) === Array.isArray(v) && typeof v === typeof fallback ? v : fallback;
  } catch {
    return fallback;
  }
}

export const settings: Settings = {
  sound: true,
  speak: false,
  engine: "stockfish",
  level: 2,
  color: "w",
  lastBoard: null,
  autoConnect: true,
  puzzleRating: 1000,
  theme: "system",
  boardTheme: "green",
  pieceSet: "cburnett",
  clock: "",
  moveDelay: 500,
  ...stored<Partial<Settings>>("settings", {}),
};

export function applyTheme(): void {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.board = settings.boardTheme;
}

export function saveSettings(): void {
  localStorage.setItem("settings", JSON.stringify(settings));
  applyTheme();
  refresh();
}

export interface SavedGame {
  id: number;
  date: string;
  title: string;
  white: string;
  black: string;
  result: string;
  moves: number;
  pgn: string;
}

export const library: { games: SavedGame[] } = {
  games: stored<SavedGame[]>("games", []),
};

export function addGame(g: SavedGame): void {
  library.games = [g, ...library.games].slice(0, 200);
  localStorage.setItem("games", JSON.stringify(library.games));
}

/** Adds every game found in PGN text. Returns how many were added. */
export async function importPgn(text: string): Promise<number> {
  const { Chess } = await import("chess.js");
  const parts = text.replace(/\r/g, "").split(/\n\s*\n(?=\[)/).map((p) => p.trim()).filter(Boolean);
  const added: SavedGame[] = [];
  for (const part of parts) {
    const c = new Chess();
    try {
      c.loadPgn(part);
    } catch {
      continue;
    }
    if (!c.history().length) continue;
    const h = c.header() as Record<string, string | null>;
    const tag = (k: string, fallback: string) => (h[k] && h[k] !== "?" ? String(h[k]) : fallback);
    added.push({
      id: Date.now() + added.length,
      date: tag("Date", "").includes("?") || !tag("Date", "") ? "Imported" : tag("Date", "").replace(/\./g, "-"),
      title: tag("Event", "Imported game"),
      white: tag("White", "White"),
      black: tag("Black", "Black"),
      result: tag("Result", "*"),
      moves: Math.ceil(c.history().length / 2),
      pgn: part,
    });
  }
  if (added.length) {
    library.games = [...added.reverse(), ...library.games].slice(0, 200);
    localStorage.setItem("games", JSON.stringify(library.games));
  }
  refresh();
  return added.length;
}

/** Saves text as a file where the platform allows it, otherwise copies it. */
export async function exportText(name: string, text: string): Promise<void> {
  if (/Android|iPhone|iPad/.test(navigator.userAgent)) return copy(text, "Copied. Paste it into a file or another app.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/x-chess-pgn" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export function deleteGame(id: number): void {
  library.games = library.games.filter((g) => g.id !== id);
  localStorage.setItem("games", JSON.stringify(library.games));
  refresh();
}

export const ui: { page: Page; toast: string } = { page: "play", toast: "" };

type Fn = () => void;
/** Run before every render (board sync, analysis). */
export const hooks: Fn[] = [];
const subs = new Set<Fn>();

export function subscribe(fn: Fn): () => void {
  subs.add(fn);
  return () => subs.delete(fn);
}

let running = false;
export function refresh(): void {
  if (running) return;
  running = true;
  try {
    hooks.forEach((h) => h());
  } finally {
    running = false;
  }
  subs.forEach((s) => s());
}

let toastTimer = 0;
export function toast(message: string): void {
  ui.toast = message;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    ui.toast = "";
    refresh();
  }, 3500);
  refresh();
}

export function go(page: Page): void {
  if (page !== "play" && ui.page === "play") enterLayer();
  ui.page = page;
  leaveLayer();
  refresh();
}

// The system back button (Android) and the browser's back go through history. The app
// keeps one extra history entry while something can be backed out of, so "back" returns
// to the Play page or asks about leaving a game instead of closing the app.
let layered = false;
export function enterLayer(): void {
  if (layered) return;
  layered = true;
  try {
    history.pushState({ boardlink: 1 }, "");
  } catch {
    /* history unavailable: back simply does the platform default */
  }
}
/** Drops the extra entry once there is nothing left to back out of. */
export function leaveLayer(): void {
  if (!layered || ui.page !== "play" || backHandler.fn) return;
  layered = false;
  skipPop = true;
  history.back();
}
let skipPop = false;
/** Set by the game screen: returns true when it handled "back" itself. */
export const backHandler: { fn: (() => boolean) | null } = { fn: null };
window.addEventListener("popstate", () => {
  if (skipPop) {
    skipPop = false;
    return;
  }
  layered = false;
  if (backHandler.fn?.()) return;
  if (ui.page !== "play") {
    ui.page = "play";
    refresh();
  }
});

export async function copy(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast("Could not copy");
  }
}
