// Games that run entirely on this device: against an engine, and two players on the board.
import { Chess, type Move } from "chess.js";
import { ENGINES, Engine } from "../engine";
import { placementOf } from "../sync";
import { game, lastMove, resultText, setSession, type Color, type Session } from "../core/session";
import { announce, beep, speak } from "../core/sound";
import { refresh, settings } from "../core/store";

export function startComputerGame(): void {
  const color: Color = settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color;
  const info = ENGINES.find((e) => e.id === settings.engine) ?? ENGINES[0];
  const level = info.levels[Math.min(settings.level, info.levels.length - 1)];
  const chess = new Chess();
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
    dispose: () => engine.dispose(),
  };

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
    dispose() {},
  };
  setSession(s);
}
