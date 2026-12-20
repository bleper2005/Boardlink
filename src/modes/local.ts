// Games that run entirely on this device: against an engine, and two players on the board.
import { Chess, type Move } from "chess.js";
import { ENGINES, Engine } from "../engine";
import { placementOf } from "../sync";
import { game, lastMove, resultText, setSession, type Color, type Session } from "../core/session";
import { announce, beep, speak } from "../core/sound";
import { hooks, refresh, settings, stored } from "../core/store";

/** A local game in progress, kept so it survives the app being closed by the system. */
export interface Resumable {
  kind: "computer" | "otb";
  /** Starting position when the game did not start from the usual one. */
  fen0?: string;
  moves: string[];
  color: Color | "both";
  engine: string;
  level: number;
  clock: string;
  times?: { w: number; b: number };
  title: string;
}
const RESUME_KEY = "resume";
let tracked: { s: Session; base: Omit<Resumable, "moves" | "times" | "title">; written: string } | null = null;

hooks.push(() => {
  if (!tracked) return;
  const { s, base } = tracked;
  if (game.session !== s || s.over) {
    // Left or finished in the normal way: nothing to resume.
    localStorage.removeItem(RESUME_KEY);
    tracked = null;
    return;
  }
  const moves = s.chess.history();
  const key = moves.length + ":" + (s.clock?.running ?? "");
  if (key === tracked.written) return;
  tracked.written = key;
  const c = s.clock;
  const spent = c?.running ? Date.now() - c.at : 0;
  const times = c ? { w: c.w - (c.running === "w" ? spent : 0), b: c.b - (c.running === "b" ? spent : 0) } : undefined;
  const data: Resumable = { ...base, moves, times, title: s.title };
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(data));
  } catch {
    /* storage full: resuming is a convenience */
  }
});

/** The game that was open when the app last closed, if any. */
export function resumable(): Resumable | null {
  if (game.session) return null;
  const r = stored<Resumable | null>(RESUME_KEY, null);
  return r && Array.isArray(r.moves) && r.moves.length > 0 && (r.kind === "computer" || r.kind === "otb") ? r : null;
}
export function discardResumable(): void {
  localStorage.removeItem(RESUME_KEY);
  refresh();
}
export function resumeLocal(): void {
  const r = resumable();
  if (!r) return;
  if (r.kind === "otb") startOtbGame(r);
  else startComputerGame(r.fen0, r);
}
function replay(chess: Chess, moves: string[]): void {
  for (const san of moves) {
    try {
      chess.move(san);
    } catch {
      break; // keep what could be replayed
    }
  }
}

/** Runs a clock on a local game. Returns the function to call after every move. */
function runClock(s: Session, setting: string, times?: { w: number; b: number }): { punch(): void; stop(): void } {
  const [minutes, inc] = setting.split("+").map(Number);
  if (!minutes) return { punch() {}, stop() {} };
  s.clock = { w: minutes * 60000, b: minutes * 60000, running: null, at: Date.now() };
  const clock = s.clock;
  if (times && Number.isFinite(times.w) && Number.isFinite(times.b)) {
    clock.w = Math.max(1000, times.w);
    clock.b = Math.max(1000, times.b);
    clock.running = s.chess.history().length >= 2 ? s.chess.turn() : null;
  }
  const settle = () => {
    if (clock.running) clock[clock.running] -= Date.now() - clock.at;
    clock.at = Date.now();
  };
  const timer = window.setInterval(() => {
    if (s.over) return void (clock.running && (settle(), (clock.running = null)));
    if (!clock.running || clock[clock.running] - (Date.now() - clock.at) > 0) return;
    settle();
    clock[clock.running] = 0;
    s.over = `${clock.running === "w" ? "White" : "Black"} ran out of time`;
    clock.running = null;
    beep(330, 300);
    refresh();
  }, 200);
  return {
    punch() {
      settle();
      const moved = s.chess.turn() === "w" ? "b" : "w";
      if (clock.running) clock[moved] += (inc || 0) * 1000;
      // Like on Lichess, the clocks start once both sides have moved.
      clock.running = s.over || s.chess.history().length < 2 ? null : s.chess.turn();
    },
    stop: () => clearInterval(timer),
  };
}

/** Starts a game against the chosen engine. With `fen`, play continues from that position and you take the side to move. */
export function startComputerGame(fen?: string, restore?: Resumable): void {
  const color: Color =
    restore && restore.color !== "both" ? restore.color
    : fen ? (fen.split(" ")[1] as Color)
    : settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color;
  const info = ENGINES.find((e) => e.id === (restore?.engine ?? settings.engine)) ?? ENGINES[0];
  const levelIndex = Math.max(0, Math.min(restore?.level ?? settings.level, info.levels.length - 1));
  const level = info.levels[levelIndex];
  const clockSetting = restore?.clock ?? settings.clock;
  let chess: Chess;
  try {
    chess = fen ? new Chess(fen) : new Chess();
  } catch {
    chess = new Chess();
    fen = undefined;
  }
  if (restore) replay(chess, restore.moves);
  let engine = new Engine(info);
  const label = `${info.name} · ${level.name}`;

  const s: Session = {
    kind: "computer",
    title: label,
    chess,
    userColor: color,
    flipped: color === "b",
    over: null,
    note: "",
    names: color === "w" ? { w: "You", b: info.name } : { w: info.name, b: "You" },
    onUserMove(m) {
      chess.move(m);
      beep();
      s.over = resultText(chess);
      clock.punch();
      refresh();
      void think();
    },
    prevPlacement() {
      const h = chess.history({ verbose: true }) as Move[];
      return chess.turn() === color && h.length >= 2 ? placementOf(h[h.length - 2].before) : undefined;
    },
    takeback() {
      if (chess.turn() !== color || chess.history().length < 2) return;
      chess.undo();
      chess.undo();
      s.over = null;
      refresh();
    },
    resign() {
      s.over = "You resigned";
      refresh();
    },
    again: () => startComputerGame(),
    dispose() {
      engine.dispose();
      clock.stop();
    },
  };
  s.over = resultText(chess);
  const clock = runClock(s, clockSetting, restore?.times);
  tracked = { s, base: { kind: "computer", fen0: fen, color, engine: info.id, level: levelIndex, clock: clockSetting }, written: "" };

  async function think(): Promise<void> {
    if (s.over || chess.turn() === color) return;
    s.note = `${info.name} is thinking`;
    refresh();
    const fen = chess.fen();
    let uci = await engine.bestMove(fen, level);
    if (game.session !== s || s.over || chess.fen() !== fen) return;
    if (!uci) {
      // Start the engine again once before giving up.
      engine.dispose();
      engine = new Engine(info);
      uci = await engine.bestMove(fen, level);
      if (game.session !== s || s.over || chess.fen() !== fen) return;
    }
    s.note = "";
    let played = false;
    if (uci) {
      try {
        chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        played = true;
        announce(lastMove(chess));
      } catch {
        /* an illegal answer is treated like no answer */
      }
    }
    if (!played) {
      s.over = `${info.name} stopped responding`;
      s.note = "Start a new game, or choose another engine.";
      refresh();
      return;
    }
    s.over = resultText(chess);
    clock.punch();
    refresh();
  }

  setSession(s);
  void think();
}

export function startOtbGame(restore?: Resumable): void {
  const chess = new Chess();
  if (restore) replay(chess, restore.moves);
  const clockSetting = restore?.clock ?? settings.clock;
  const s: Session = {
    kind: "otb",
    title: "Over the board",
    chess,
    userColor: "both",
    flipped: false,
    over: null,
    note: "",
    names: { w: "White", b: "Black" },
    onUserMove(m) {
      chess.move(m);
      beep();
      speak(m.san);
      s.over = resultText(chess);
      clock.punch();
      refresh();
    },
    prevPlacement() {
      const m = lastMove(chess);
      return m ? placementOf(m.before) : undefined;
    },
    takeback() {
      chess.undo();
      s.over = null;
      refresh();
    },
    again: () => startOtbGame(),
    dispose: () => clock.stop(),
  };
  s.over = resultText(chess);
  const clock = runClock(s, clockSetting, restore?.times);
  tracked = { s, base: { kind: "otb", color: "both", engine: "", level: 0, clock: clockSetting }, written: "" };
  setSession(s);
}
