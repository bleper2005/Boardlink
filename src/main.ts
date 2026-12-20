import { Chess, type Move } from "chess.js";
import * as api from "./api";
import type { BoardState, FoundBoard, DriverInfo } from "./api";
import * as li from "./lichess";
import { ENGINES, Engine } from "./engine";
import { collapse, renderBoard } from "./boardview";
import { LiftTracker, describeMismatch, expand, placementOf, sqName, syncStep } from "./sync";

// ---------- settings ----------
interface Settings {
  sound: boolean;
  speak: boolean;
  engine: string;
  level: number;
  color: "w" | "b" | "r";
  lastBoard: { address: string; name: string; driver: string } | null;
  autoConnect: boolean;
  puzzleRating: number;
}
const settings: Settings = {
  sound: true, speak: false, engine: "stockfish", level: 2, color: "w", lastBoard: null, autoConnect: true, puzzleRating: 1000,
  ...JSON.parse(localStorage.getItem("settings") ?? "{}"),
};
function saveSettings() {
  localStorage.setItem("settings", JSON.stringify(settings));
}

// ---------- session model ----------
type Color = "w" | "b";
interface Clock {
  w: number;
  b: number;
  running: Color | null;
  at: number;
}
interface Session {
  kind: "engine" | "free" | "lichess" | "puzzle";
  title: string;
  chess: Chess;
  userColor: Color | "both";
  flipped: boolean;
  names: { w: string; b: string };
  over: string | null;
  note: string;
  clock?: Clock;
  drawOffer?: boolean;
  saved?: boolean;
  onUserMove(m: Move): void;
  takeback?(): void;
  prevPlacement?(): string | undefined;
  resign?(): void;
  draw?(): void;
  dispose(): void;
}

let board: BoardState;
let session: Session | null = null;
let view: "home" | "lichess" | "analysis" = "home";
let analysis: { engine: Engine | null; turn: "w" | "b"; fen: string; line: string; score: string; depth: number } = { engine: null, turn: "w", fen: "", line: "", score: "", depth: 0 };
let dialog: "connect" | "settings" | null = null;
let scan: { busy: boolean; found: FoundBoard[]; error: string; showAll: boolean } = { busy: false, found: [], error: "", showAll: false };
let drivers: DriverInfo[] = [];
let ports: string[] = [];
let syncText = "";
let mismatch: string[] = [];
let pending: { key: string; timer: number } | null = null;
const lifts = new LiftTracker();
let selected: string | null = null; // on-screen move input
let vSelected: string | null = null; // virtual board
let toast = "";
let lichessUser: { id: string; username: string } | null = null;
let lichessBusy = "";
let seekAbort: AbortController | null = null;
let eventAbort: AbortController | null = null;

const $app = document.getElementById("app")!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// ---------- sound ----------
let audio: AudioContext | null = null;
function beep(freq = 520, ms = 90) {
  if (!settings.sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.15, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch {
    /* no audio */
  }
}
const PIECE_NAMES: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" };
function speak(san: string) {
  if (!settings.speak || !("speechSynthesis" in window)) return;
  let t = san.replace(/[+#]/g, "");
  if (t === "O-O") t = "castles short";
  else if (t === "O-O-O") t = "castles long";
  else {
    t = t.replace(/=([QRBN])/, (_, p) => ` promotes to ${PIECE_NAMES[p]}`).replace("x", " takes ");
    t = t.replace(/^[KQRBN]/, (p) => PIECE_NAMES[p] + " ");
    t = t.replace(/([a-h])([1-8])/g, "$1 $2");
  }
  if (san.includes("#")) t += ", checkmate";
  else if (san.includes("+")) t += ", check";
  speechSynthesis.speak(new SpeechSynthesisUtterance(t));
}
function announceOpponent(m: Move | undefined) {
  if (!m) return;
  beep(660, 120);
  speak(m.san);
}

// ---------- saved games ----------
interface SavedGame {
  id: number;
  date: string;
  title: string;
  white: string;
  black: string;
  result: string;
  moves: number;
  pgn: string;
}
let games: SavedGame[] = JSON.parse(localStorage.getItem("games") ?? "[]");
function pgnOf(s: Session): string {
  const c = s.chess;
  c.header("Event", s.title, "White", s.names.w, "Black", s.names.b, "Date", new Date().toISOString().slice(0, 10).replace(/-/g, "."));
  return c.pgn();
}
function saveGame(s: Session) {
  if (s.saved || s.kind === "puzzle" || s.chess.history().length < 2) return;
  s.saved = true;
  games.unshift({
    id: Date.now(), date: new Date().toLocaleDateString(), title: s.title, white: s.names.w, black: s.names.b,
    result: s.over ?? "Unfinished", moves: Math.ceil(s.chess.history().length / 2), pgn: pgnOf(s),
  });
  games = games.slice(0, 200);
  localStorage.setItem("games", JSON.stringify(games));
}

// ---------- keep the screen on during a game ----------
let wake: any = null;
async function wakeLock(on: boolean) {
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
  if (document.visibilityState === "visible" && session) {
    wake = null;
    wakeLock(true);
  }
});

// ---------- game helpers ----------
function resultText(c: Chess): string | null {
  if (c.isCheckmate()) return `Checkmate. ${c.turn() === "w" ? "Black" : "White"} wins`;
  if (c.isStalemate()) return "Draw by stalemate";
  if (c.isInsufficientMaterial()) return "Draw: not enough material";
  if (c.isThreefoldRepetition()) return "Draw by repetition";
  if (c.isDraw()) return "Draw";
  return null;
}
function lastMove(c: Chess): Move | undefined {
  const h = c.history({ verbose: true }) as Move[];
  return h[h.length - 1];
}

function setSession(s: Session | null) {
  if (session) saveGame(session);
  session?.dispose();
  session = s;
  wakeLock(!!s);
  selected = null;
  cancelPending();
  update();
}

function startEngineGame() {
  const color: Color = settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color;
  const info = ENGINES.find((e) => e.id === settings.engine) ?? ENGINES[0];
  const level = info.levels[Math.min(settings.level, info.levels.length - 1)];
  const chess = new Chess();
  const engine = new Engine(info);
  const label = `${info.name} (${level.name})`;
  const s: Session = {
    kind: "engine",
    title: `${info.name} · ${level.name}`,
    chess, userColor: color, flipped: color === "b", over: null, note: "",
    names: color === "w" ? { w: "You", b: label } : { w: label, b: "You" },
    onUserMove(m) {
      chess.move(m);
      beep();
      s.over = resultText(chess);
      update();
      think();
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
      update();
    },
    resign() {
      s.over = "You resigned";
      update();
    },
    dispose: () => engine.dispose(),
  };
  async function think() {
    if (s.over || chess.turn() === color) return;
    s.note = "Computer is thinking";
    update();
    const uci = await engine.bestMove(chess.fen(), level);
    if (session !== s || s.over) return;
    s.note = "";
    if (uci) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      announceOpponent(lastMove(chess));
    }
    s.over = resultText(chess);
    update();
  }
  setSession(s);
  think();
}

function startFreeGame() {
  const chess = new Chess();
  const s: Session = {
    kind: "free", title: "Over the board", chess, userColor: "both", flipped: false, over: null, note: "",
    names: { w: "White", b: "Black" },
    onUserMove(m) {
      chess.move(m);
      beep();
      speak(m.san);
      s.over = resultText(chess);
      update();
    },
    prevPlacement() {
      const m = lastMove(chess);
      return m ? placementOf(m.before) : undefined;
    },
    takeback() {
      chess.undo();
      s.over = null;
      update();
    },
    dispose() {},
  };
  setSession(s);
}

// ---------- puzzles ----------
type Puzzle = [id: string, fen: string, moves: string, rating: number, themes: string];
let puzzles: Puzzle[] | null = null;
let puzzleHint = "";

async function startPuzzle() {
  try {
    puzzles ??= await (await fetch("/data/puzzles.json")).json();
  } catch {
    toast = "Could not load puzzles";
    return update();
  }
  const near = puzzles!.filter((p) => Math.abs(p[3] - settings.puzzleRating) <= 120);
  const pool = near.length ? near : puzzles!;
  const [id, fen, line, rating, themes] = pool[Math.floor(Math.random() * pool.length)];
  const solution = line.split(" ");
  const chess = new Chess(fen);
  const play = (uci: string) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  play(solution[0]);
  const color = chess.turn();
  let step = 1;
  let failed = false;
  puzzleHint = "";
  const finish = () => {
    const delta = failed ? -12 : Math.round(8 + Math.max(-6, Math.min(12, (rating - settings.puzzleRating) / 20)));
    settings.puzzleRating = Math.max(400, settings.puzzleRating + delta);
    saveSettings();
    s.over = failed ? `Solved with help. Your puzzle rating: ${settings.puzzleRating}` : `Solved. Your puzzle rating: ${settings.puzzleRating}`;
    beep(880, 200);
  };
  const s: Session = {
    kind: "puzzle",
    title: `Puzzle ${id} · ${rating}`,
    chess, userColor: color, flipped: color === "b", over: null,
    note: `Find the best move for ${color === "w" ? "White" : "Black"}`,
    names: { w: color === "w" ? "You" : "Puzzle", b: color === "b" ? "You" : "Puzzle" },
    onUserMove(m) {
      const uci = m.from + m.to + (m.promotion ?? "");
      const right = uci === solution[step] || (themes.includes("mate") && m.san.includes("#"));
      if (!right) {
        failed = true;
        beep(220, 250);
        s.note = `${m.san} is not it. Put the piece back and try again`;
        return update();
      }
      chess.move(m);
      beep();
      step++;
      puzzleHint = "";
      if (step >= solution.length || chess.isGameOver()) {
        finish();
        return update();
      }
      s.note = "Correct. Keep going";
      update();
      const reply = solution[step];
      setTimeout(() => {
        if (session !== s) return;
        play(reply);
        step++;
        announceOpponent(lastMove(chess));
        if (step >= solution.length) finish();
        update();
      }, 500);
    },
    dispose() {},
  };
  (s as any).hint = () => {
    failed = true;
    const next = solution[step];
    if (next) puzzleHint = puzzleHint ? `Answer: ${next.slice(0, 2)} → ${next.slice(2, 4)}` : `Move the piece on ${next.slice(0, 2)}`;
    update();
  };
  setSession(s);
}

// ---------- analysis of whatever is on the board ----------
function analysisFen(): string | null {
  const placement = board.status === "connected" ? board.placement : "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
  if (!placement || placement.includes("?")) return null;
  const cells = expand(placement);
  if (cells.filter((c) => c === "K").length !== 1 || cells.filter((c) => c === "k").length !== 1) return null;
  const at = (sq: number, p: string) => cells[sq] === p;
  let castle = "";
  if (at(4, "K") && at(7, "R")) castle += "K";
  if (at(4, "K") && at(0, "R")) castle += "Q";
  if (at(60, "k") && at(63, "r")) castle += "k";
  if (at(60, "k") && at(56, "r")) castle += "q";
  const fen = `${placement} ${analysis.turn} ${castle || "-"} - 0 1`;
  try {
    new Chess(fen);
    return fen;
  } catch {
    return null;
  }
}

function runAnalysis() {
  if (view !== "analysis" || session) {
    analysis.engine?.dispose();
    analysis.engine = null;
    analysis.fen = "";
    return;
  }
  const fen = analysisFen();
  if (fen === analysis.fen) return;
  analysis.fen = fen ?? "";
  analysis.line = "";
  analysis.score = "";
  analysis.depth = 0;
  if (!fen) return;
  analysis.engine ??= new Engine(ENGINES[0]);
  analysis.engine.analyse(fen, (i) => {
    if (analysis.fen !== fen) return;
    const c = new Chess(fen);
    const san: string[] = [];
    for (const u of i.pv.slice(0, 8)) {
      try {
        san.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
      } catch {
        break;
      }
    }
    analysis.line = san.join(" ");
    analysis.score = i.score;
    analysis.depth = i.depth;
    const el = document.getElementById("an-out");
    if (el) el.innerHTML = analysisOut();
  });
}

function analysisOut(): string {
  if (!analysis.fen) return `<p>Put a legal position on the board (both kings present).</p>`;
  if (!analysis.score) return `<p>Thinking…</p>`;
  return `<div class="score">${esc(analysis.score)}</div><p>Depth ${analysis.depth}</p><p class="pv">${esc(analysis.line)}</p>`;
}

function analysisView(): string {
  return `<div class="game">
    <div class="boardcol"><div id="aboard"></div></div>
    <div class="panel">
      <h2>Analysis</h2>
      <p>Shows what Stockfish thinks of the position on your board. Move pieces freely.</p>
      <div class="segs"><button class="seg ${analysis.turn === "w" ? "act" : ""}" data-act="an-turn" data-v="w">White to move</button><button class="seg ${analysis.turn === "b" ? "act" : ""}" data-act="an-turn" data-v="b">Black to move</button></div>
      <div id="an-out">${analysisOut()}</div>
      <div class="row"><button data-act="an-fen">Copy FEN</button><button data-act="view-home">Close</button></div>
      ${board.kind === "virtual" ? `<div class="virtual"><h3>Virtual board</h3><div id="vboard"></div></div>` : ""}
    </div></div>`;
}

// ---------- lichess ----------
const LI_STATUS: Record<string, string> = {
  mate: "Checkmate", resign: "Resignation", stalemate: "Stalemate", timeout: "Opponent left",
  draw: "Draw", outoftime: "Time out", aborted: "Game aborted", noStart: "Game not started",
};

async function lichessInit() {
  try {
    if (await li.finishLogin()) view = "lichess";
  } catch (e) {
    toast = String((e as Error).message);
  }
  if (!li.token()) return update();
  try {
    lichessUser = await li.account();
    listenLichessEvents();
  } catch (e) {
    toast = String((e as Error).message);
  }
  update();
}

function listenLichessEvents() {
  eventAbort?.abort();
  eventAbort = new AbortController();
  const signal = eventAbort.signal;
  const run = async () => {
    while (!signal.aborted && li.token()) {
      try {
        await li.stream("/api/stream/event", (ev) => {
          if (ev.type === "gameStart" && ev.game?.gameId && ev.game.source !== "import") {
            if (session?.kind === "lichess" && !session.over) return;
            if (session && session.kind !== "lichess" && !session.over) return;
            seekAbort = null;
            lichessBusy = "";
            startLichessGame(ev.game.gameId);
          }
        }, signal);
      } catch {
        /* reconnect below */
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
  };
  run();
}

function startLichessGame(gameId: string) {
  const me = lichessUser?.id;
  let initialFen = "startpos";
  const abort = new AbortController();
  const s: Session = {
    kind: "lichess", title: "Lichess", chess: new Chess(), userColor: "w", flipped: false, over: null, note: "Loading game",
    names: { w: "White", b: "Black" },
    onUserMove(m) {
      const uci = m.from + m.to + (m.promotion ?? "");
      s.chess.move(m);
      beep();
      update();
      li.move(gameId, uci).catch((e) => {
        toast = String(e.message);
        s.chess.undo();
        update();
      });
    },
    resign() {
      const fn = s.chess.history().length < 2 ? "abort" : "resign";
      li.action(gameId, fn).catch((e) => ((toast = String(e.message)), update()));
    },
    draw() {
      li.action(gameId, "draw/yes").catch((e) => ((toast = String(e.message)), update()));
    },
    dispose: () => abort.abort(),
  };
  const applyState = (st: any) => {
    const c = initialFen === "startpos" ? new Chess() : new Chess(initialFen);
    for (const u of String(st.moves ?? "").split(" ").filter(Boolean)) {
      try {
        c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      } catch {
        // king-takes-rook castling notation
        const map: Record<string, string> = { e1h1: "e1g1", e1a1: "e1c1", e8h8: "e8g8", e8a8: "e8c8" };
        if (map[u]) c.move({ from: map[u].slice(0, 2), to: map[u].slice(2, 4) });
      }
    }
    const grew = c.history().length > s.chess.history().length;
    s.chess = c;
    if (grew && c.turn() === s.userColor) announceOpponent(lastMove(c));
    const running = st.status === "started" && c.history().length >= 2 ? c.turn() : null;
    s.clock = { w: st.wtime, b: st.btime, running, at: Date.now() };
    s.drawOffer = s.userColor === "w" ? !!st.bdraw : !!st.wdraw;
    if (st.status !== "started" && st.status !== "created") {
      const who = st.winner ? (st.winner === "white" ? "White wins" : "Black wins") : "";
      s.over = [LI_STATUS[st.status] ?? st.status, who].filter(Boolean).join(". ");
      beep(330, 300);
    }
    s.note = "";
    update();
  };
  const player = (p: any) => (p?.aiLevel ? `Lichess AI level ${p.aiLevel}` : `${p?.name ?? "?"}${p?.rating ? ` (${p.rating})` : ""}`);
  li.stream(`/api/board/game/stream/${gameId}`, (ev) => {
    if (ev.type === "gameFull") {
      initialFen = ev.initialFen ?? "startpos";
      s.userColor = ev.black?.id === me ? "b" : "w";
      s.flipped = s.userColor === "b";
      s.names = { w: player(ev.white), b: player(ev.black) };
      s.title = `Lichess · ${ev.speed ?? ""}${ev.rated ? " rated" : ""}`;
      applyState(ev.state);
    } else if (ev.type === "gameState") applyState(ev);
    else if (ev.type === "opponentGone") {
      s.note = ev.gone ? "Opponent left the game" : "";
      update();
    }
  }, abort.signal).catch((e) => {
    if (abort.signal.aborted) return;
    s.note = "Connection to Lichess lost";
    toast = String(e.message);
    update();
  });
  view = "home";
  setSession(s);
}

async function lichessSeek(min: number, inc: number, rated: boolean) {
  seekAbort?.abort();
  seekAbort = new AbortController();
  lichessBusy = `Looking for an opponent (${min}+${inc})`;
  update();
  try {
    await li.seek(min, inc, rated, seekAbort.signal);
  } catch (e) {
    if ((e as Error).name !== "AbortError") toast = String((e as Error).message);
  }
  if (lichessBusy.startsWith("Looking")) lichessBusy = "";
  update();
}

async function lichessAi(level: number, min: number, inc: number) {
  lichessBusy = "Starting game";
  update();
  try {
    const color = settings.color === "r" ? "random" : settings.color === "w" ? "white" : "black";
    const g = await li.challengeAi(level, min, inc, color);
    lichessBusy = "";
    if (g.id && !(session?.kind === "lichess" && !session.over)) startLichessGame(g.id);
  } catch (e) {
    lichessBusy = "";
    toast = String((e as Error).message);
    update();
  }
}

// ---------- sync between physical board and game ----------
function cancelPending() {
  if (pending) clearTimeout(pending.timer);
  pending = null;
}

function sync() {
  mismatch = [];
  syncText = "";
  if (!session || board.status !== "connected" || !board.placement) {
    cancelPending();
    if (board.status === "connected") api.setLeds([]);
    return;
  }
  const s = session;
  const canMove = !s.over && (s.userColor === "both" || s.chess.turn() === s.userColor);
  const lifted = lifts.update(s.chess.fen(), board.placement);
  const r = syncStep(s.chess, board.placement, canMove, s.takeback ? s.prevPlacement?.() : undefined, lifted);
  if (r.kind === "move" || r.kind === "takeback") {
    const key = r.kind + board.placement;
    if (pending?.key !== key) {
      cancelPending();
      const placement = board.placement;
      const timer = window.setTimeout(() => {
        pending = null;
        if (session !== s || board.placement !== placement) return;
        if (r.kind === "move") s.onUserMove(r.move);
        else s.takeback?.();
      }, r.kind === "move" ? 350 : 900);
      pending = { key, timer };
    }
    api.setLeds([]);
    return;
  }
  cancelPending();
  if (r.kind === "synced") {
    api.setLeds([]);
    syncText = s.over ? "" : canMove ? "Your move" : "Waiting for the other side";
    return;
  }
  mismatch = r.squares;
  syncText = s.over && r.squares.length > 6 ? "" : describeMismatch(s.chess, r.squares);
  api.setLeds(s.over ? [] : r.squares);
}

// ---------- on-screen input (when no board is connected) ----------
function clickSquare(sq: string) {
  const s = session;
  if (!s || s.over || board.status === "connected") return;
  if (!(s.userColor === "both" || s.chess.turn() === s.userColor)) return;
  if (selected) {
    const mv = (s.chess.moves({ verbose: true }) as Move[]).find(
      (m) => m.from === selected && m.to === sq && (!m.promotion || m.promotion === "q"),
    );
    selected = null;
    if (mv) return s.onUserMove(mv);
  }
  const p = s.chess.get(sq as any);
  selected = p && p.color === s.chess.turn() ? sq : null;
  update();
}

function clickVirtual(sq: string) {
  if (!board.placement) return;
  const cells = expand(board.placement);
  const idx = (n: string) => "abcdefgh".indexOf(n[0]) + (Number(n[1]) - 1) * 8;
  if (vSelected && vSelected !== sq) {
    cells[idx(sq)] = cells[idx(vSelected)];
    cells[idx(vSelected)] = "";
    vSelected = null;
    api.virtualSet(collapse(cells));
    return;
  }
  vSelected = vSelected === sq || !cells[idx(sq)] ? null : sq;
  update();
}

// ---------- rendering ----------
function fmtClock(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(t / 60);
  const sec = String(t % 60).padStart(2, "0");
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
function clockNow(c: Clock, color: Color): number {
  return c.running === color ? c[color] - (Date.now() - c.at) : c[color];
}

function boardChip(): string {
  if (board.status === "connected") {
    const bat = board.battery != null ? ` · ${board.battery}%${board.charging ? " charging" : ""}` : "";
    return `<button class="chip on" data-act="dialog-connect"><i></i>${esc(board.name ?? "Board")}${bat}</button>`;
  }
  if (board.status === "connecting") return `<button class="chip" data-act="dialog-connect">Connecting…</button>`;
  return `<button class="chip off" data-act="dialog-connect">Connect a board</button>`;
}

function homeView(): string {
  const info = ENGINES.find((e) => e.id === settings.engine) ?? ENGINES[0];
  const engines = ENGINES.map((e) => `<option value="${e.id}" ${e.id === info.id ? "selected" : ""}>${e.name}</option>`).join("");
  const levels = info.levels.map((l, i) => `<option value="${i}" ${i === settings.level ? "selected" : ""}>${l.name}${l.elo ? ` (~${l.elo})` : ""}</option>`).join("");
  const colors = ([["w", "White"], ["b", "Black"], ["r", "Random"]] as const)
    .map(([v, n]) => `<button class="seg ${settings.color === v ? "act" : ""}" data-act="color" data-v="${v}">${n}</button>`).join("");
  return `
  <div class="home">
    ${board.status !== "connected" ? `<div class="banner">No board connected. <button class="link" data-act="dialog-connect">Connect a board</button> or play with the mouse.</div>` : ""}
    <div class="cards">
      <section class="card">
        <h2>Play the computer</h2>
        <p>${esc(info.about)} Runs on this device, offline.</p>
        <label>Engine <select data-act="engine">${engines}</select></label>
        <label>Strength <select data-act="level">${levels}</select></label>
        <div class="segs">${colors}</div>
        <button class="primary" data-act="start-engine">Start game</button>
      </section>
      <section class="card">
        <h2>Chess.com</h2>
        <p>Opens the full chess.com site. Sign in there as usual, start any game, and your board plays the moves.</p>
        <button class="primary" data-act="site" data-v="chesscom">Play online</button>
        <button data-act="site" data-v="chesscom-computer">Play bots</button>
        <details><summary>Sign-in help</summary><p>Sign in with your chess.com username and password. Google blocks its sign-in button inside apps, so if your account uses Google, first add a password on chess.com under Settings → Account.</p></details>
      </section>
      <section class="card">
        <h2>Lichess</h2>
        <p>Rapid and classical pairing, or play the Lichess AI, through the official Board API.</p>
        <button class="primary" data-act="view-lichess">${lichessUser ? `Play as ${esc(lichessUser.username)}` : "Sign in to Lichess"}</button>
      </section>
      <section class="card">
        <h2>Puzzles</h2>
        <p>Set up the position on your board with the lights as a guide, then find the winning move. Your rating: ${settings.puzzleRating}.</p>
        <button class="primary" data-act="start-puzzle">Solve a puzzle</button>
      </section>
      <section class="card">
        <h2>Analysis</h2>
        <p>Set up any position on the board and see the engine's evaluation and best line.</p>
        <button class="primary" data-act="view-analysis">Analyse the board</button>
      </section>
      <section class="card">
        <h2>Over the board</h2>
        <p>Two players on the board. Moves are recorded so you can copy the PGN afterwards.</p>
        <button class="primary" data-act="start-free">Start recording</button>
      </section>
    </div>
    ${games.length ? `<h3>Recent games</h3><ul class="games">${games.slice(0, 30).map((g) => `<li>
      <span><b>${esc(g.white)}</b> – <b>${esc(g.black)}</b><br><small>${esc(g.date)} · ${esc(g.title)} · ${g.moves} moves · ${esc(g.result)}</small></span>
      <span class="row"><button data-act="g-copy" data-id="${g.id}">Copy PGN</button><button data-act="g-del" data-id="${g.id}">Delete</button></span></li>`).join("")}</ul>` : ""}
  </div>`;
}

function lichessView(): string {
  if (!lichessUser) {
    return `<div class="home"><section class="card wide">
      <h2>Lichess</h2>
      <p>Sign in on lichess.org and allow “Play games with the board API”. Boardlink never sees your password.</p>
      <button class="primary" data-act="li-login">Sign in with Lichess</button>
      <details><summary>Use a personal API token instead</summary>
        <p>Create a token with the <b>board:play</b> scope at lichess.org/account/oauth/token and paste it here.</p>
        <input id="li-token" placeholder="lip_…" autocomplete="off" />
        <button data-act="li-token">Use token</button>
      </details>
      <button data-act="view-home">Back</button>
    </section></div>`;
  }
  const tc = [[10, 0], [10, 5], [15, 10], [30, 0], [30, 20]];
  const ai = [1, 2, 3, 4, 5, 6, 7, 8];
  return `<div class="home"><section class="card wide">
    <h2>Lichess · ${esc(lichessUser.username)}</h2>
    ${lichessBusy ? `<div class="banner">${esc(lichessBusy)} ${seekAbort ? `<button class="link" data-act="li-cancel">Cancel</button>` : ""}</div>` : ""}
    <h3>Find an opponent</h3>
    <p>The Board API allows rapid and classical pairing. Blitz is only possible against the AI or a friend's challenge.</p>
    <label class="check"><input type="checkbox" id="li-rated" /> Rated</label>
    <div class="row">${tc.map(([m, i]) => `<button data-act="li-seek" data-m="${m}" data-i="${i}">${m}+${i}</button>`).join("")}</div>
    <h3>Play the Lichess AI</h3>
    <label>Time <select id="li-ai-tc"><option value="5,3">5+3</option><option value="10,0" selected>10+0</option><option value="15,10">15+10</option><option value="30,0">30+0</option></select></label>
    <div class="row">${ai.map((l) => `<button data-act="li-ai" data-l="${l}">Level ${l}</button>`).join("")}</div>
    <h3>Friends</h3>
    <p>Challenges you accept on lichess.org (rapid or slower) open here automatically.</p>
    <div class="row"><button data-act="li-resume">Resume a game in progress</button><button data-act="view-home">Back</button><button data-act="li-logout">Sign out</button></div>
  </section></div>`;
}

function gameView(s: Session): string {
  const h = s.chess.history();
  let moves = "";
  for (let i = 0; i < h.length; i += 2) moves += `<li><b>${i / 2 + 1}.</b> <span>${h[i]}</span> <span>${h[i + 1] ?? ""}</span></li>`;
  const top: Color = s.flipped ? "w" : "b";
  const bottom: Color = s.flipped ? "b" : "w";
  const side = (c: Color) => `<div class="player ${!s.over && s.chess.turn() === c ? "turn" : ""}">
      <span>${esc(s.names[c])}</span>${s.clock ? `<span class="clock" data-clock="${c}">${fmtClock(clockNow(s.clock, c))}</span>` : ""}</div>`;
  const waitingBoard = mismatch.length > 0 && !s.over;
  const status = s.over ?? (s.kind === "puzzle" ? (waitingBoard ? syncText : puzzleHint || s.note) : s.note || syncText || (s.chess.isCheck() ? "Check" : ""));
  return `
  <div class="game">
    <div class="boardcol">
      ${side(top)}
      <div id="board"></div>
      ${side(bottom)}
    </div>
    <div class="panel">
      <h2>${esc(s.title)}</h2>
      <div class="status ${s.over ? "over" : mismatch.length ? "warn" : ""}">${esc(status) || "&nbsp;"}</div>
      ${s.drawOffer && !s.over ? `<div class="banner">Your opponent offers a draw. <button class="link" data-act="draw">Accept</button></div>` : ""}
      <ol class="moves">${moves}</ol>
      <div class="row">
        <button data-act="flip">Flip</button>
        ${s.takeback && !s.over && h.length ? `<button data-act="takeback">Take back</button>` : ""}
        ${s.draw && !s.over ? `<button data-act="draw">Offer draw</button>` : ""}
        ${s.resign && !s.over ? `<button data-act="resign">${s.kind === "lichess" && h.length < 2 ? "Abort" : "Resign"}</button>` : ""}
        ${s.kind === "puzzle" ? `${s.over ? "" : `<button data-act="puzzle-hint">Hint</button>`}<button class="${s.over ? "primary" : ""}" data-act="start-puzzle">${s.over ? "Next puzzle" : "Skip"}</button>` : `<button data-act="pgn">Copy PGN</button>`}
        <button data-act="leave">${s.over || s.kind === "free" ? "Close" : "Quit game"}</button>
      </div>
      ${board.kind === "virtual" ? `
      <div class="virtual">
        <h3>Virtual board</h3>
        <p>This stands in for a real board. Click a piece, then a square. Lit squares are the board's LEDs.</p>
        <div id="vboard"></div>
        <div class="row"><button data-act="v-match">Match game position</button><button data-act="v-reset">Start position</button>${vSelected ? `<button data-act="v-remove">Remove ${vSelected}</button>` : ""}</div>
      </div>` : ""}
    </div>
  </div>`;
}

function connectDialog(): string {
  let body = "";
  if (board.status === "connected") {
    body = `<p><b>${esc(board.name ?? "")}</b>${board.battery != null ? ` · battery ${board.battery}%` : ""}</p>
      ${board.caps?.experimental ? `<p class="warnText">Support for this board is experimental. Please report how it works.</p>` : ""}
      ${board.placement ? `<div id="dboard"></div><p class="small">Live view of the pieces on the board.</p>` : `<p class="small">Waiting for the board to report its pieces…</p>`}
      <div class="row"><button data-act="led-test">Test lights</button><button data-act="disconnect">Disconnect</button></div>`;
  } else {
    const known = scan.found.filter((f) => f.driver);
    const other = scan.found.filter((f) => !f.driver);
    const serialDrivers = drivers.filter((d) => d.transport === "serial");
    const opts = drivers.filter((d) => d.transport === "ble").map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("");
    body = `
      <p>Turn the board on, then scan. Close the manufacturer's app first; a board can only talk to one app at a time.</p>
      <div class="row"><button class="primary" data-act="scan" ${scan.busy ? "disabled" : ""}>${scan.busy ? "Scanning…" : "Scan for boards"}</button>
      <button data-act="virtual">Use a virtual board</button></div>
      ${scan.error ? `<p class="warnText">${esc(scan.error)}</p>` : ""}
      ${board.info ? `<p class="warnText">${esc(board.info)}</p>` : ""}
      <ul class="found">${known.map((f) => `<li><span>${esc(f.name)}</span><button class="primary" data-act="connect" data-a="${esc(f.address)}">Connect</button></li>`).join("")}</ul>
      ${!scan.busy && scan.found.length && !known.length ? `<p>No supported board found nearby.</p>` : ""}
      ${other.length ? `<details ${scan.showAll ? "open" : ""}><summary>Other Bluetooth devices (${other.length})</summary>
        <p class="small">If your board is listed under another name, pick its type and connect.</p>
        <label>Board type <select id="drv">${opts}</select></label>
        <ul class="found">${other.map((f) => `<li><span>${esc(f.name)}</span><button data-act="connect" data-a="${esc(f.address)}">Connect</button></li>`).join("")}</ul></details>` : ""}
      ${api.inApp && serialDrivers.length ? `<details><summary>USB or serial board (DGT, Certabo)</summary>
        ${ports.length ? `<label>Port <select id="port">${ports.map((p) => `<option>${esc(p)}</option>`).join("")}</select></label>
        <label>Board type <select id="sdrv">${serialDrivers.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}</select></label>
        <div class="row"><button class="primary" data-act="connect-serial">Connect</button><button data-act="ports">Refresh</button></div>`
        : `<p class="small">No serial ports found. Plug the board in, then refresh.</p><button data-act="ports">Refresh</button>`}
      </details>` : ""}
      <details><summary>Supported boards</summary><ul>${drivers.map((d) => `<li>${esc(d.name)}${d.experimental ? " (experimental)" : ""}</li>`).join("")}</ul></details>`;
  }
  return `<div class="modal" data-act="close-dialog"><div class="sheet" data-stop>
    <h2>Board</h2>${body}
    <div class="row end"><button data-act="close-dialog">Close</button></div></div></div>`;
}

function settingsDialog(): string {
  const chk = (k: keyof Settings, label: string) =>
    `<label class="check"><input type="checkbox" data-set="${k}" ${settings[k] ? "checked" : ""}/> ${label}</label>`;
  return `<div class="modal" data-act="close-dialog"><div class="sheet" data-stop>
    <h2>Settings</h2>
    ${chk("sound", "Sound when a move is played")}
    ${chk("speak", "Say the opponent's moves out loud")}
    ${chk("autoConnect", "Reconnect to the last board on start")}
    <p class="small">Boardlink ${"0.1.0"} · free software under the GPL-3.0 licence.</p>
    <div class="row end"><button data-act="close-dialog">Close</button></div></div></div>`;
}

function update() {
  if (session?.over) saveGame(session);
  sync();
  runAnalysis();
  const main = session ? gameView(session) : view === "lichess" ? lichessView() : view === "analysis" ? analysisView() : homeView();
  $app.innerHTML = `
    <header><button class="brand" data-act="view-home">Boardlink</button><span class="grow"></span>
      ${boardChip()}<button class="chip" data-act="dialog-settings">Settings</button></header>
    <main>${main}</main>
    ${toast ? `<div class="toast" data-act="toast">${esc(toast)}</div>` : ""}
    ${dialog === "connect" ? connectDialog() : dialog === "settings" ? settingsDialog() : ""}`;
  const s = session;
  const $b = document.getElementById("board");
  if (s && $b) {
    const lm = lastMove(s.chess);
    renderBoard($b, placementOf(s.chess.fen()), {
      flipped: s.flipped, lastMove: lm ? [lm.from, lm.to] : null, marks: mismatch, selected, onSquare: clickSquare,
    });
  }
  const $v = document.getElementById("vboard");
  if ($v && board.placement) renderBoard($v, board.placement, { flipped: s?.flipped, leds: board.leds, selected: vSelected, onSquare: clickVirtual });
  const $a = document.getElementById("aboard");
  if ($a) renderBoard($a, board.status === "connected" && board.placement ? board.placement : "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR");
  const $d = document.getElementById("dboard");
  if ($d && board.placement) renderBoard($d, board.placement, { leds: board.leds });
}

setInterval(() => {
  const c = session?.clock;
  if (!c || session?.over) return;
  document.querySelectorAll<HTMLElement>("[data-clock]").forEach((el) => {
    el.textContent = fmtClock(clockNow(c, el.dataset.clock as Color));
  });
}, 250);

// ---------- actions ----------
async function doScan() {
  scan = { ...scan, busy: true, error: "" };
  update();
  try {
    scan.found = await api.scanBoards();
    if (!api.inApp) scan.error = "Bluetooth scanning needs the installed app. Use the virtual board here.";
  } catch (e) {
    scan.error = String(e);
  }
  scan.busy = false;
  update();
}

async function doConnect(f: FoundBoard, driver: string) {
  try {
    await api.connectBoard(f, driver);
    settings.lastBoard = { address: f.address, name: f.name, driver };
    saveSettings();
  } catch (e) {
    scan.error = `Could not connect: ${e}`;
  }
  update();
}

let reconnecting = false;
async function reconnectLoop() {
  if (reconnecting) return;
  reconnecting = true;
  for (let i = 0; i < 30 && board.status === "none" && settings.lastBoard && settings.autoConnect; i++) {
    await autoConnect();
    if (board.status !== "none") break;
    await new Promise((r) => setTimeout(r, 4000));
  }
  reconnecting = false;
}

async function autoConnect() {
  const last = settings.lastBoard;
  if (!api.inApp || !settings.autoConnect || !last || board.status !== "none") return;
  try {
    const found = await api.scanBoards();
    const hit = found.find((f) => f.address === last.address);
    if (hit && board.status === "none") await api.connectBoard(hit, last.driver);
  } catch {
    /* stay disconnected */
  }
}

$app.addEventListener("change", (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.set) {
    (settings as any)[t.dataset.set] = t.checked;
    saveSettings();
  } else if (t.dataset.act === "level") {
    settings.level = Number(t.value);
    saveSettings();
  } else if (t.dataset.act === "engine") {
    settings.engine = t.value;
    saveSettings();
    update();
  }
});

$app.addEventListener("click", async (e) => {
  const target = e.target as HTMLElement;
  const el = target.closest<HTMLElement>("[data-act]");
  if (!el) return;
  if (el.classList.contains("modal") && target.closest("[data-stop]")) return;
  const act = el.dataset.act!;
  const s = session;
  switch (act) {
    case "dialog-connect": dialog = "connect"; if (!drivers.length) drivers = await api.listDrivers(); ports = await api.serialPorts().catch(() => []); break;
    case "ports": ports = await api.serialPorts().catch(() => []); break;
    case "connect-serial": {
      const port = (document.getElementById("port") as HTMLSelectElement).value;
      const drv = (document.getElementById("sdrv") as HTMLSelectElement).value;
      try {
        await api.connectSerial(port, drv);
      } catch (err) {
        scan.error = String(err);
      }
      break;
    }
    case "dialog-settings": dialog = "settings"; break;
    case "close-dialog": dialog = null; break;
    case "toast": toast = ""; break;
    case "view-home": if (!session) view = "home"; break;
    case "view-lichess": view = "lichess"; break;
    case "view-analysis": view = "analysis"; break;
    case "an-turn": analysis.turn = el.dataset.v as "w" | "b"; break;
    case "an-fen": if (analysis.fen) await navigator.clipboard.writeText(analysis.fen).catch(() => {}); toast = analysis.fen ? "FEN copied" : "No legal position on the board"; break;
    case "color": settings.color = el.dataset.v as Settings["color"]; saveSettings(); break;
    case "start-engine": return startEngineGame();
    case "start-free": return startFreeGame();
    case "start-puzzle": return void startPuzzle();
    case "puzzle-hint": (s as any)?.hint?.(); return;
    case "site": return void api.openSite(el.dataset.v!);
    case "scan": return void doScan();
    case "virtual": await api.connectVirtual(); dialog = null; break;
    case "disconnect": settings.lastBoard = null; saveSettings(); await api.disconnectBoard(); break;
    case "connect": {
      const f = scan.found.find((x) => x.address === el.dataset.a);
      const drv = f?.driver ?? (document.getElementById("drv") as HTMLSelectElement | null)?.value;
      if (f && drv) return void doConnect(f, drv);
      break;
    }
    case "led-test": {
      const all = Array.from({ length: 64 }, (_, i) => sqName(i));
      for (const group of [all.filter((_, i) => i % 8 < 4), all.filter((_, i) => i % 8 >= 4), ["a1", "h1", "a8", "h8"], []]) {
        await api.setLeds(group);
        await new Promise((r) => setTimeout(r, 500));
      }
      return;
    }
    case "flip": if (s) s.flipped = !s.flipped; break;
    case "takeback": s?.takeback?.(); return;
    case "resign": if (s && confirm(s.chess.history().length < 2 && s.kind === "lichess" ? "Abort this game?" : "Resign this game?")) s.resign?.(); return;
    case "draw": s?.draw?.(); toast = "Draw offer sent"; break;
    case "pgn": {
      if (!s) break;
      await navigator.clipboard.writeText(pgnOf(s)).catch(() => {});
      toast = "PGN copied";
      break;
    }
    case "leave":
      if (s && !s.over && s.kind !== "free" && s.kind !== "puzzle" && !confirm("Leave this game?")) return;
      if (s?.kind === "lichess" && !s.over) s.resign?.();
      return setSession(null);
    case "g-copy": {
      const g = games.find((x) => String(x.id) === el.dataset.id);
      if (g) await navigator.clipboard.writeText(g.pgn).catch(() => {});
      toast = "PGN copied";
      break;
    }
    case "g-del":
      games = games.filter((x) => String(x.id) !== el.dataset.id);
      localStorage.setItem("games", JSON.stringify(games));
      break;
    case "v-match": if (s) await api.virtualSet(placementOf(s.chess.fen())); return;
    case "v-reset": await api.virtualSet("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR"); return;
    case "v-remove": {
      if (!vSelected || !board.placement) return;
      const cells = expand(board.placement);
      cells["abcdefgh".indexOf(vSelected[0]) + (Number(vSelected[1]) - 1) * 8] = "";
      vSelected = null;
      await api.virtualSet(collapse(cells));
      return;
    }
    case "li-login": return void li.login();
    case "li-token": {
      const v = (document.getElementById("li-token") as HTMLInputElement).value.trim();
      if (v) {
        li.setToken(v);
        await lichessInit();
      }
      return;
    }
    case "li-logout": eventAbort?.abort(); await li.logout(); lichessUser = null; break;
    case "li-seek": return void lichessSeek(Number(el.dataset.m), Number(el.dataset.i), (document.getElementById("li-rated") as HTMLInputElement).checked);
    case "li-cancel": seekAbort?.abort(); seekAbort = null; lichessBusy = ""; break;
    case "li-ai": {
      const [m, i] = (document.getElementById("li-ai-tc") as HTMLSelectElement).value.split(",").map(Number);
      return void lichessAi(Number(el.dataset.l), m, i);
    }
    case "li-resume": {
      try {
        const games = await li.playing();
        if (games.length) return startLichessGame(games[0].gameId);
        toast = "No game in progress";
      } catch (err) {
        toast = String((err as Error).message);
      }
      break;
    }
  }
  update();
});

// ---------- boot ----------
(async () => {
  board = await api.init();
  api.onBoardState((b) => {
    const dropped = board.status === "connected" && b.status === "none" && b.info?.startsWith("Board disconnected");
    board = b;
    update();
    if (dropped) reconnectLoop();
  });
  update();
  lichessInit();
  autoConnect();
})();
