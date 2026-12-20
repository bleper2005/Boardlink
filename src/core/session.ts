// A session is one thing being played on the board: a game, a puzzle, a recording.
import type { Chess, Move } from "chess.js";
import { addGame, refresh } from "./store";

export type Color = "w" | "b";

export interface Clock {
  w: number;
  b: number;
  running: Color | null;
  at: number;
}

export interface Session {
  kind: "computer" | "otb" | "lichess" | "puzzle";
  title: string;
  chess: Chess;
  /** Which side is played on this board. */
  userColor: Color | "both";
  flipped: boolean;
  names: { w: string; b: string };
  /** Result text once finished. */
  over: string | null;
  /** Short message from the mode ("Stockfish is thinking", puzzle feedback). */
  note: string;
  clock?: Clock;
  drawOffer?: boolean;
  saved?: boolean;
  /** Called when the board shows a legal move for the user. The mode applies it. */
  onUserMove(m: Move): void;
  takeback?(): void;
  /** Placement to watch for as a takeback gesture. */
  prevPlacement?(): string | undefined;
  resign?(): void;
  draw?(): void;
  hint?(): void;
  next?(): void;
  /** Start another game with the same settings. */
  again?(): void;
  dispose(): void;
}

export const game: { session: Session | null } = { session: null };

/** Called when the session changes, so the board link can drop pending state. */
export const onSessionChange: (() => void)[] = [];

export function resultText(c: Chess): string | null {
  if (c.isCheckmate()) return `Checkmate. ${c.turn() === "w" ? "Black" : "White"} wins`;
  if (c.isStalemate()) return "Draw by stalemate";
  if (c.isInsufficientMaterial()) return "Draw: not enough material";
  if (c.isThreefoldRepetition()) return "Draw by repetition";
  if (c.isDraw()) return "Draw";
  return null;
}

export function lastMove(c: Chess): Move | undefined {
  const h = c.history({ verbose: true }) as Move[];
  return h[h.length - 1];
}

export function pgnOf(s: Session): string {
  s.chess.header(
    "Event", s.title, "White", s.names.w, "Black", s.names.b,
    "Date", new Date().toISOString().slice(0, 10).replace(/-/g, "."),
  );
  return s.chess.pgn();
}

export function saveSession(s: Session): void {
  if (s.saved || s.kind === "puzzle" || s.chess.history().length < 2) return;
  s.saved = true;
  addGame({
    id: Date.now(),
    date: new Date().toLocaleDateString(),
    title: s.title,
    white: s.names.w,
    black: s.names.b,
    result: s.over ?? "Unfinished",
    moves: Math.ceil(s.chess.history().length / 2),
    pgn: pgnOf(s),
  });
}

let wake: { release(): Promise<void> } | null = null;
async function keepAwake(on: boolean): Promise<void> {
  try {
    if (on && !wake) wake = await (navigator as any).wakeLock?.request("screen");
    else if (!on && wake) {
      await wake.release();
      wake = null;
    }
  } catch {
    wake = null;
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && game.session) {
    wake = null;
    void keepAwake(true);
  }
});

export function setSession(s: Session | null): void {
  if (game.session) saveSession(game.session);
  game.session?.dispose();
  game.session = s;
  void keepAwake(!!s);
  onSessionChange.forEach((f) => f());
  refresh();
}
