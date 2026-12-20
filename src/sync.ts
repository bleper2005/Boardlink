// Pure logic that compares the physical board with the game position.
// Shared by the app and the chess-site bridge.
import { Chess, type Move } from "chess.js";

export const FILES = "abcdefgh";

export function placementOf(fen: string): string {
  return fen.split(" ")[0];
}

/** Expand a FEN placement into 64 entries, index = rank*8+file (a1 = 0). "" = empty. */
export function expand(placement: string): string[] {
  const out: string[] = new Array(64).fill("");
  const ranks = placement.split("/");
  for (let i = 0; i < 8; i++) {
    const r = 7 - i;
    let f = 0;
    for (const c of ranks[i] ?? "") {
      if (c >= "1" && c <= "8") f += Number(c);
      else {
        if (f < 8) out[r * 8 + f] = c;
        f++;
      }
    }
  }
  return out;
}

export function sqName(i: number): string {
  return FILES[i % 8] + (Math.floor(i / 8) + 1);
}

/** Boards without piece recognition report '?' for every occupied square. */
export function isOccupancyOnly(placement: string): boolean {
  return placement.includes("?");
}

function same(a: string, b: string, occupancy: boolean): boolean {
  return occupancy ? (a === "") === (b === "") : a === b;
}

/** Squares where the physical board differs from the expected position. */
export function diffSquares(expected: string, physical: string): string[] {
  const e = expand(expected);
  const p = expand(physical);
  const occ = isOccupancyOnly(physical);
  const out: string[] = [];
  for (let i = 0; i < 64; i++) if (!same(e[i], p[i], occ)) out.push(sqName(i));
  return out;
}

function equal(expected: string, physical: string): boolean {
  return diffSquares(expected, physical).length === 0;
}

/** Find the legal move that turns the game position into what is on the board. */
/**
 * @param lifted squares that were seen empty since the game position last matched.
 *   Boards without piece recognition need it to tell captures apart: the captured
 *   piece's square must have been emptied at some point.
 */
export function findMove(chess: Chess, physical: string, lifted?: Set<string>): Move | null {
  const moves = chess.moves({ verbose: true }) as Move[];
  const hits: Move[] = [];
  for (const m of moves) {
    const after = placementOf(m.after);
    if (equal(after, physical)) {
      hits.push(m);
      continue;
    }
    if (m.promotion === "q" && !isOccupancyOnly(physical)) {
      // Pawn left on the last rank without swapping it: treat as a queen.
      const sq = expand(after);
      const idx = FILES.indexOf(m.to[0]) + (Number(m.to[1]) - 1) * 8;
      const p = expand(physical);
      sq[idx] = m.color === "w" ? "P" : "p";
      if (sq.every((v, i) => v === p[i])) hits.push(m);
    }
  }
  if (lifted && isOccupancyOnly(physical)) {
    // Without piece recognition, lifting a piece looks exactly like capturing with it.
    // Only accept a capture once the captured piece's square has been seen empty.
    for (let i = hits.length - 1; i >= 0; i--) {
      const m = hits[i];
      if (m.captured && !m.flags.includes("e") && !lifted.has(m.to)) hits.splice(i, 1);
    }
  }
  if (hits.length === 0) return null;
  if (hits.length === 1) return hits[0];
  if (lifted) {
    const narrowed = hits.filter((m) => !m.captured || m.flags.includes("e") || lifted.has(m.to));
    const caps = narrowed.filter((m) => m.captured && lifted.has(m.to));
    const pick = caps.length ? caps : narrowed;
    if (pick.length === 1) return pick[0];
    if (pick.length > 1 && pick.every((m) => m.from === pick[0].from && m.to === pick[0].to)) {
      return pick.find((m) => m.promotion === "q") ?? pick[0];
    }
  }
  // Occupancy-only boards cannot tell promotions apart: prefer the queen.
  const q = hits.find((m) => m.promotion === "q");
  if (q && hits.every((m) => m.from === q.from && m.to === q.to)) return q;
  return null;
}

/**
 * True while a legal move is being made: every square the move does not touch is as
 * expected, and each square it does touch is still as before, already as after, or empty
 * (the piece is in the hand).
 */
export function inTransit(chess: Chess, physical: string): boolean {
  const occ = isOccupancyOnly(physical);
  const e = expand(placementOf(chess.fen()));
  const p = expand(physical);
  for (const m of chess.moves({ verbose: true }) as Move[]) {
    const a = expand(placementOf(m.after));
    let ok = true;
    for (let i = 0; i < 64 && ok; i++) {
      if (e[i] === a[i]) ok = same(e[i], p[i], occ);
      else ok = p[i] === "" || same(e[i], p[i], occ) || same(a[i], p[i], occ);
    }
    if (ok) return true;
  }
  return false;
}

/**
 * True when `move` is a rook move that is also the rook's half of a legal castle.
 * A player who castles by moving the rook first passes through this position, so it
 * deserves a longer wait before it is taken as the move.
 */
export function couldBeCastling(chess: Chess, move: Move): boolean {
  if (move.piece !== "r") return false;
  const rank = move.color === "w" ? "1" : "8";
  return (chess.moves({ verbose: true }) as Move[]).some(
    (m) =>
      (m.flags.includes("k") && move.from === "h" + rank && move.to === "f" + rank) ||
      (m.flags.includes("q") && move.from === "a" + rank && move.to === "d" + rank),
  );
}

export type SyncResult =
  | { kind: "synced" }
  | { kind: "move"; move: Move }
  | { kind: "takeback" }
  /** A legal move is half done: a piece is in the hand. */
  | { kind: "moving" }
  | { kind: "mismatch"; squares: string[] };

/**
 * @param canMove  whether the side to move is played on this board
 * @param previousPlacement placement one user-turn ago, to detect takebacks (optional)
 */
export function syncStep(
  chess: Chess,
  physical: string,
  canMove: boolean,
  previousPlacement?: string,
  lifted?: Set<string>,
): SyncResult {
  const expected = placementOf(chess.fen());
  if (equal(expected, physical)) return { kind: "synced" };
  if (canMove) {
    const move = findMove(chess, physical, lifted);
    if (move) return { kind: "move", move };
    if (previousPlacement && equal(previousPlacement, physical)) return { kind: "takeback" };
    if (inTransit(chess, physical)) return { kind: "moving" };
  }
  return { kind: "mismatch", squares: diffSquares(expected, physical) };
}

/** Human hint for a mismatch: "e7 → e5" when it looks like a single move to replay. */
export function describeMismatch(chess: Chess, squares: string[]): string {
  const hist = chess.history({ verbose: true }) as Move[];
  const last = hist[hist.length - 1];
  if (last && squares.includes(last.from) && squares.includes(last.to) && squares.length <= 4) {
    return `Play ${last.san} on the board (${last.from} → ${last.to})`;
  }
  if (squares.length > 12) return "Set up the position on the board";
  return `Fix the lit squares: ${squares.join(" ")}`;
}

/** Remembers which occupied squares were emptied since the position last changed. */
export class LiftTracker {
  private fen = "";
  readonly lifted = new Set<string>();
  update(fen: string, physical: string): Set<string> {
    if (fen !== this.fen) {
      this.fen = fen;
      this.lifted.clear();
    }
    const e = expand(placementOf(fen));
    const p = expand(physical);
    for (let i = 0; i < 64; i++) if (e[i] && !p[i]) this.lifted.add(sqName(i));
    return this.lifted;
  }
}
