// Games that run entirely on this device: against an engine, and two players on the board.
import { Chess, type Move } from "chess.js";
import { ENGINES, Engine } from "../engine";
import { placementOf } from "../sync";
import { game, lastMove, resultText, setSession, type Color, type Session } from "../core/session";
import { announce, beep, speak } from "../core/sound";
import { refresh, settings } from "../core/store";

/** Runs a clock on a local game. Returns the function to call after every move. */
function runClock(s: Session): { punch(): void; stop(): void } {
  const [minutes, inc] = settings.clock.split("+").map(Number);
  if (!minutes) return { punch() {}, stop() {} };
  s.clock = { w: minutes * 60000, b: minutes * 60000, running: null, at: Date.now() };
  const clock = s.clock;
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
export function startComputerGame(fen?: string): void {
  const color: Color = fen ? (fen.split(" ")[1] as Color) : settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color;
  const info = ENGINES.find((e) => e.id === settings.engine) ?? ENGINES[0];
  const level = info.levels[Math.min(settings.level, info.levels.length - 1)];
  const chess = fen ? new Chess(fen) : new Chess();
  const engine = new Engine(info);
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
    dispose() {
      engine.dispose();
      clock.stop();
    },
  };
  const clock = runClock(s);

  async function think(): Promise<void> {
    if (s.over || chess.turn() === color) return;
    s.note = `${info.name} is thinking`;
    refresh();
    const uci = await engine.bestMove(chess.fen(), level);
    if (game.session !== s || s.over) return;
    s.note = "";
    if (uci) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      announce(lastMove(chess));
    }
    s.over = resultText(chess);
    clock.punch();
    refresh();
  }

  setSession(s);
  void think();
}

export function startOtbGame(): void {
  const chess = new Chess();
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
    dispose: () => clock.stop(),
  };
  const clock = runClock(s);
  setSession(s);
}
