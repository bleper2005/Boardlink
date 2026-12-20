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
  ...JSON.parse(localStorage.getItem("settings") ?? "{}"),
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
  games: JSON.parse(localStorage.getItem("games") ?? "[]"),
};

export function addGame(g: SavedGame): void {
  library.games = [g, ...library.games].slice(0, 200);
  localStorage.setItem("games", JSON.stringify(library.games));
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
  ui.page = page;
  refresh();
}

export async function copy(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast("Could not copy");
  }
}
