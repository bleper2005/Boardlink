// The link between the physical board and the current session: connection state,
// move detection, lights, and the one-line instruction shown on the game screen.
import type { Move } from "chess.js";
import * as api from "../api";
import type { BoardState, DriverInfo, FoundBoard } from "../api";
import { LiftTracker, couldBeCastling, diffSquares, expand, placementOf, sqName, syncStep } from "../sync";
import { game, onSessionChange } from "./session";
import { hooks, refresh, saveSettings, settings } from "./store";

export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

export interface Instruction {
  /** go: your turn · wait: other side · fix: board differs · over: finished · idle: nothing to do */
  tone: "go" | "wait" | "fix" | "over" | "idle";
  title: string;
  detail: string;
}

export const link: {
  board: BoardState;
  /** Squares where the board differs from the game. */
  mismatch: string[];
  instruction: Instruction;
  drivers: DriverInfo[];
  ports: string[];
  scan: { busy: boolean; found: FoundBoard[]; error: string };
  /** Square picked on screen when playing without a board. */
  selected: string | null;
  /** Square picked on the virtual board. */
  vSelected: string | null;
  /** A pawn move made on screen that still needs its promotion piece. */
  promotion: { from: string; to: string } | null;
} = {
  board: { status: "none", kind: "", driver: null, name: null, caps: null, placement: null, battery: null, charging: null, info: null, leds: [] },
  mismatch: [],
  instruction: { tone: "idle", title: "", detail: "" },
  drivers: [],
  ports: [],
  scan: { busy: false, found: [], error: "" },
  selected: null,
  vSelected: null,
  promotion: null,
};

export const connected = (): boolean => link.board.status === "connected";

const lifts = new LiftTracker();
/** How long a piece may stay in the hand before the missing square is pointed out. */
const TRANSIT_MS = 12000;
let transit: { key: string; since: number } | null = null;
let pending: { key: string; timer: number } | null = null;
/** A move the mode refused (a wrong puzzle answer): do not offer it again until the board changes. */
let rejected = "";
/** Game position the board last agreed with. A piece in the hand only counts as a move in
 *  progress after that; before it, the player is still carrying out the other side's move. */
let syncedFen = "";

function lights(squares: string[]): void {
  if (!connected()) return;
  const want = [...squares].sort().join();
  if (want === [...link.board.leds].sort().join()) return;
  void api.setLeds(squares);
}

function cancelPending(): void {
  if (pending) clearTimeout(pending.timer);
  pending = null;
}

onSessionChange.push(() => {
  cancelPending();
  rejected = "";
  syncedFen = "";
  transit = null;
  link.selected = null;
  link.promotion = null;
});

function describe(squares: string[], last: Move | undefined): { title: string; detail: string } {
  if (last && squares.includes(last.from) && squares.includes(last.to) && squares.length <= 4) {
    return { title: `Play ${last.san}`, detail: `${last.from} → ${last.to}` };
  }
  if (squares.length > 12) return { title: "Set up the position", detail: `${squares.length} squares to fix. The lit squares show where.` };
  return { title: "Check the board", detail: `These squares differ: ${squares.join(" ")}` };
}

/** Compare board and session; schedule moves, set lights, write the instruction. */
function resync(): void {
  const s = game.session;
  link.mismatch = [];
  if (!s) {
    cancelPending();
    link.instruction = { tone: "idle", title: "", detail: "" };
    lights([]);
    return;
  }
  const toMove = s.chess.turn();
  const mine = s.userColor === "both" || toMove === s.userColor;
  const other = s.names[toMove];
  const base: Instruction = s.over
    ? { tone: "over", title: s.over, detail: "" }
    : mine
      ? { tone: "go", title: s.userColor === "both" ? `${toMove === "w" ? "White" : "Black"} to move` : "Your move", detail: s.note }
      : { tone: "wait", title: s.note || `Waiting for ${other}`, detail: "" };

  if (!connected() || !link.board.placement) {
    cancelPending();
    link.instruction = base.tone === "go" && !base.detail ? { ...base, detail: "No board connected. Tap a piece, then a square." } : base;
    return;
  }

  const placement = link.board.placement;
  const lifted = lifts.update(s.chess.fen(), placement);
  let r = syncStep(s.chess, placement, mine && !s.over, s.takeback ? s.prevPlacement?.() : undefined, lifted);
  const wrong = () => ({ kind: "mismatch" as const, squares: diffSquares(placementOf(s.chess.fen()), placement) });
  if (r.kind === "synced") syncedFen = s.chess.fen();
  if (r.kind === "moving" && syncedFen !== s.chess.fen()) r = wrong();
  if (r.kind === "move" && rejected === s.chess.fen() + placement) r = wrong();
  if (r.kind === "moving") {
    const key = s.chess.fen() + placement;
    if (transit?.key !== key) {
      transit = { key, since: Date.now() };
      window.setTimeout(refresh, TRANSIT_MS + 100);
    }
    if (Date.now() - transit.since < TRANSIT_MS) {
      cancelPending();
      lights([]);
      link.instruction = base;
      return;
    }
    r = wrong();
  } else transit = null;

  if (r.kind === "move" || r.kind === "takeback") {
    const key = r.kind + s.chess.fen() + placement;
    if (pending?.key !== key) {
      cancelPending();
      const timer = window.setTimeout(() => {
        pending = null;
        if (game.session !== s || link.board.placement !== placement) return;
        const before = s.chess.fen();
        if (r.kind === "move") {
          s.onUserMove(r.move);
          if (s.chess.fen() === before) {
            rejected = before + placement;
            refresh();
          }
        } else s.takeback?.();
      }, r.kind === "takeback" ? Math.max(900, settings.moveDelay * 2)
        : couldBeCastling(s.chess, r.move) ? Math.max(2500, settings.moveDelay) // room to bring the king over
        : settings.moveDelay);
      pending = { key, timer };
    }
    lights([]);
    link.instruction = base;
    return;
  }
  cancelPending();
  if (r.kind === "synced") {
    lights([]);
    link.instruction = base;
    return;
  }
  link.mismatch = r.squares;
  if (s.over) {
    lights([]);
    link.instruction = base;
    return;
  }
  lights(r.squares);
  const h = s.chess.history({ verbose: true }) as Move[];
  const d = describe(r.squares, h[h.length - 1]);
  link.instruction = { tone: "fix", title: d.title, detail: s.kind === "puzzle" && s.note && r.squares.length <= 4 ? s.note : d.detail };
}

hooks.push(resync);

// ---------- input without a board ----------
export function clickSquare(sq: string): void {
  const s = game.session;
  if (!s || s.over || connected()) return;
  if (!(s.userColor === "both" || s.chess.turn() === s.userColor)) return;
  link.promotion = null;
  if (link.selected) {
    const from = link.selected;
    link.selected = null;
    const mv = (s.chess.moves({ verbose: true }) as Move[]).find(
      (m) => m.from === from && m.to === sq && (!m.promotion || m.promotion === "q"),
    );
    if (mv?.promotion) {
      link.promotion = { from, to: sq };
      return refresh();
    }
    if (mv) return s.onUserMove(mv);
  }
  const p = s.chess.get(sq as never);
  link.selected = p && p.color === s.chess.turn() ? sq : null;
  refresh();
}

/** Finishes a pawn move made on screen with the chosen piece. */
export function promote(piece: "q" | "r" | "b" | "n"): void {
  const s = game.session;
  const p = link.promotion;
  link.promotion = null;
  if (!s || !p || s.over) return refresh();
  const mv = (s.chess.moves({ verbose: true }) as Move[]).find((m) => m.from === p.from && m.to === p.to && m.promotion === piece);
  if (mv) s.onUserMove(mv);
  else refresh();
}

// ---------- virtual board ----------
const idx = (sq: string) => "abcdefgh".indexOf(sq[0]) + (Number(sq[1]) - 1) * 8;

export function collapse(cells: string[]): string {
  const ranks: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let out = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = cells[r * 8 + f];
      if (!p) empty++;
      else {
        if (empty) out += empty;
        empty = 0;
        out += p;
      }
    }
    if (empty) out += empty;
    ranks.push(out);
  }
  return ranks.join("/");
}

export function clickVirtual(sq: string): void {
  const placement = link.board.placement;
  if (!placement) return;
  const cells = expand(placement);
  if (link.vSelected && link.vSelected !== sq) {
    cells[idx(sq)] = cells[idx(link.vSelected)];
    cells[idx(link.vSelected)] = "";
    link.vSelected = null;
    void api.virtualSet(collapse(cells));
    return;
  }
  link.vSelected = link.vSelected === sq || !cells[idx(sq)] ? null : sq;
  refresh();
}

export function virtualRemove(): void {
  if (!link.vSelected || !link.board.placement) return;
  const cells = expand(link.board.placement);
  cells[idx(link.vSelected)] = "";
  link.vSelected = null;
  void api.virtualSet(collapse(cells));
}

export function virtualMatch(): void {
  const s = game.session;
  void api.virtualSet(s ? placementOf(s.chess.fen()) : START);
}

// ---------- connection ----------
export async function loadDrivers(): Promise<void> {
  if (!link.drivers.length) link.drivers = await api.listDrivers();
  link.ports = await api.serialPorts().catch(() => []);
  refresh();
}

export async function scan(): Promise<void> {
  link.scan = { ...link.scan, busy: true, error: "" };
  refresh();
  try {
    link.scan.found = await api.scanBoards();
    if (!api.inApp) link.scan.error = "Bluetooth needs the installed app. In the browser, use the virtual board.";
  } catch (e) {
    link.scan.error = String(e);
  }
  link.scan.busy = false;
  refresh();
}

export async function connect(f: FoundBoard, driver: string): Promise<void> {
  link.scan.error = "";
  try {
    await api.connectBoard(f, driver);
    settings.lastBoard = { address: f.address, name: f.name, driver };
    saveSettings();
  } catch (e) {
    link.scan.error = `Could not connect: ${e}`;
  }
  refresh();
}

export async function connectSerial(port: string, driver: string): Promise<void> {
  link.scan.error = "";
  try {
    await api.connectSerial(port, driver);
  } catch (e) {
    link.scan.error = String(e);
  }
  refresh();
}

export async function disconnect(): Promise<void> {
  settings.lastBoard = null;
  saveSettings();
  await api.disconnectBoard();
}

export async function testLights(): Promise<void> {
  const all = Array.from({ length: 64 }, (_, i) => sqName(i));
  const steps = [all.filter((_, i) => i % 8 < 4), all.filter((_, i) => i % 8 >= 4), ["a1", "h1", "a8", "h8"], []];
  for (const group of steps) {
    await api.setLeds(group);
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function autoConnect(): Promise<void> {
  const last = settings.lastBoard;
  if (!api.inApp || !settings.autoConnect || !last || link.board.status !== "none") return;
  try {
    const found = await api.scanBoards();
    const hit = found.find((f) => f.address === last.address);
    if (hit && link.board.status === "none") await api.connectBoard(hit, last.driver);
  } catch {
    /* stay disconnected */
  }
}

let reconnecting = false;
async function reconnectLoop(): Promise<void> {
  if (reconnecting) return;
  reconnecting = true;
  for (let i = 0; i < 30 && link.board.status === "none" && settings.lastBoard && settings.autoConnect; i++) {
    await autoConnect();
    if (link.board.status !== "none") break;
    await new Promise((r) => setTimeout(r, 4000));
  }
  reconnecting = false;
}

export async function initLink(): Promise<void> {
  link.board = await api.init();
  void api.setMoveDelay(settings.moveDelay);
  api.onBoardState((b) => {
    const dropped = link.board.status === "connected" && b.status === "none" && !!b.info?.startsWith("Board disconnected");
    link.board = b;
    refresh();
    if (dropped) void reconnectLoop();
  });
  refresh();
  void autoConnect();
}
