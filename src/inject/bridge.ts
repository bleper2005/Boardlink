// Runs inside supported chess sites when they are opened in the Boardlink window.
// It only relays the player's own moves from the physical board and shows the
// opponent's moves on the board's lights. It never suggests or computes moves.
import { Chess } from "chess.js";
import { LiftTracker, couldBeCastling, syncStep } from "../sync";

interface BoardState {
  status: string;
  name: string | null;
  placement: string | null;
  battery: number | null;
  leds?: string[];
  moveDelayMs?: number;
}

interface SiteAdapter {
  /** Current game, or null when no board is on the page. */
  read(): { fen: string; playingAs: "w" | "b" | "both"; over: boolean } | null;
  move(from: string, to: string, promotion?: string): void;
}

const chessCom: SiteAdapter = {
  read() {
    const el = document.querySelector("wc-chess-board, chess-board") as any;
    const game = el?.game;
    if (!game?.getFEN) return null;
    let playingAs: "w" | "b" | "both" = "both";
    try {
      const p = game.getPlayingAs?.();
      if (p === 1) playingAs = "w";
      else if (p === 2) playingAs = "b";
    } catch {
      /* analysis boards have no side */
    }
    let over = false;
    try {
      over = !!game.isGameOver?.();
    } catch {
      /* ignore */
    }
    return { fen: String(game.getFEN()), playingAs, over };
  },
  move(from, to, promotion) {
    const el = document.querySelector("wc-chess-board, chess-board") as any;
    el?.game?.move({ from, to, promotion, userGenerated: true });
  },
};

function adapterFor(host: string): SiteAdapter | null {
  if (host === "chess.com" || host.endsWith(".chess.com")) return chessCom;
  return null;
}

(function main() {
  const internals = (window as any).__TAURI_INTERNALS__;
  if (window.top !== window) return;
  const adapter = adapterFor(location.hostname);
  if (!adapter) {
    // Any other page reached from a chess site (a sign-in provider, a link that led away):
    // it gets no access to the board, only a button that leads back to the app.
    const home = String((window as any).__BOARDLINK_HOME__ ?? "");
    const isApp = !/^https?:$/.test(location.protocol) || /(^|\.)localhost$/.test(location.hostname);
    if (!home || isApp) return;
    const add = () => {
      if (!document.body || document.getElementById("boardlink-home")) return;
      const b = document.createElement("button");
      b.id = "boardlink-home";
      b.textContent = "Back to Boardlink";
      b.style.cssText =
        "position:fixed;left:10px;bottom:10px;z-index:2147483647;background:#2f6b46;color:#fff;border:0;" +
        "border-radius:999px;padding:8px 14px;font:13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.4)";
      b.onclick = () => (location.href = home);
      document.body.appendChild(b);
    };
    add();
    document.addEventListener("DOMContentLoaded", add);
    return;
  }
  if (!internals?.invoke) return;
  const invoke = (cmd: string, args?: unknown) => internals.invoke(cmd, args) as Promise<any>;

  let pill: HTMLElement | null = null;
  let text: HTMLElement | null = null;
  function ui() {
    if (pill?.isConnected || !document.body) return;
    pill = document.createElement("div");
    pill.style.cssText =
      "position:fixed;left:10px;bottom:10px;z-index:2147483647;display:flex;gap:8px;align-items:center;" +
      "background:#1f2421;color:#fff;font:13px system-ui,sans-serif;padding:6px 8px 6px 12px;border-radius:999px;" +
      "box-shadow:0 2px 8px rgba(0,0,0,.4);max-width:calc(100vw - 20px)";
    text = document.createElement("span");
    text.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    const home = document.createElement("button");
    home.textContent = "Boardlink";
    home.title = "Back to Boardlink";
    home.style.cssText = "background:#2f6b46;color:#fff;border:0;border-radius:999px;padding:5px 12px;font:inherit;cursor:pointer";
    home.onclick = () => invoke("go_home");
    pill.append(text, home);
    document.body.appendChild(pill);
  }
  function say(s: string) {
    if (text && text.textContent !== s) text.textContent = s;
  }

  const lifts = new LiftTracker();
  let pendingKey = "";
  let pendingSince = 0;
  /** A move already sent to the site; not sent again unless the board changes or time passes. */
  let sent = { key: "", at: 0 };
  let syncedFen = "";
  let lit: string[] = [];
  function leds(squares: string[]) {
    // Compare with what the board really shows, so a reconnect gets its lights back.
    if ([...squares].sort().join() === [...lit].sort().join()) return;
    lit = squares;
    invoke("set_leds", { squares }).catch(() => {});
  }

  async function tick() {
    ui();
    let board: BoardState;
    try {
      board = await invoke("board_state");
    } catch {
      return say("Boardlink is not available on this page");
    }
    if (board.status !== "connected") return say("No board connected");
    lit = board.leds ?? lit;
    const label = (board.name ?? "Board") + (board.battery != null ? ` ${board.battery}%` : "");
    const g = adapter!.read();
    if (!g || !board.placement) {
      leds([]);
      return say(`${label} · start a game`);
    }
    let chess: Chess;
    try {
      chess = new Chess(g.fen);
    } catch {
      return say(`${label} · this position is not supported`);
    }
    if (g.over) {
      leds([]);
      return say(`${label} · game over`);
    }
    const canMove = g.playingAs === "both" || chess.turn() === g.playingAs;
    let r = syncStep(chess, board.placement, canMove, undefined, lifts.update(g.fen, board.placement));
    if (r.kind === "synced") syncedFen = g.fen;
    // Before the board has matched this position, a lifted piece is the opponent's move
    // being carried out, not the start of the player's own.
    if (r.kind === "moving" && syncedFen !== g.fen) r = syncStep(chess, board.placement, false);
    if (r.kind === "move") {
      const key = g.fen + board.placement;
      if (key !== pendingKey) {
        pendingKey = key;
        pendingSince = Date.now();
      } else if (Date.now() - pendingSince >= Math.max(board.moveDelayMs ?? 500, couldBeCastling(chess, r.move) ? 2500 : 0) && !(sent.key === key && Date.now() - sent.at < 4000)) {
        sent = { key, at: Date.now() };
        try {
          adapter!.move(r.move.from, r.move.to, r.move.promotion);
        } catch {
          /* the site refused; the pill keeps showing the move */
        }
      }
      leds([]);
      return say(`${label} · ${r.move.san}`);
    }
    pendingKey = "";
    if (r.kind === "moving") {
      // A piece is in the hand: no lights, no complaint.
      leds([]);
      return say(`${label} · your move`);
    }
    if (r.kind === "mismatch") {
      leds(r.squares);
      const diff = r.squares.length > 12 ? "Set up the position on the board" : `Move on the board: ${r.squares.join(" ")}`;
      return say(`${label} · ${canMove && r.squares.length <= 2 ? "your move" : diff}`);
    }
    leds([]);
    say(`${label} · ${canMove ? "your move" : "waiting"}`);
  }

  setInterval(() => void tick(), 200);
})();
