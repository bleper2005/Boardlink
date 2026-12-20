// The screen during a game. Built to be read at a glance from across a real board:
// one large instruction, the clocks, and the position.
import { useEffect, useRef, useState } from "preact/hooks";
import { placementOf } from "../sync";
import { clickSquare, clickVirtual, connected, link, promote, virtualMatch, virtualRemove } from "../core/link";
import * as api from "../api";
import { lastMove, pgnOf, setSession, type Clock, type Color, type Session } from "../core/session";
import { backHandler, copy, enterLayer, leaveLayer, refresh } from "../core/store";
import { Board } from "./Board";
import { Icon } from "./Icon";
import { BoardChip } from "./shared";

function fmt(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(t / 60);
  const sec = String(t % 60).padStart(2, "0");
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

function ClockView({ clock, color, stopped }: { clock: Clock; color: Color; stopped: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, []);
  const running = !stopped && clock.running === color;
  const ms = running ? clock[color] - (Date.now() - clock.at) : clock[color];
  return <span class={`clock ${running ? "running" : ""} ${ms < 20000 && running ? "low" : ""}`}>{fmt(ms)}</span>;
}

function Player({ s, color }: { s: Session; color: Color }) {
  const turn = !s.over && s.chess.turn() === color;
  return (
    <div class={`player ${turn ? "turn" : ""}`}>
      <span class={`dot ${color}`} />
      <span class="name">{s.names[color]}</span>
      {s.clock && <ClockView clock={s.clock} color={color} stopped={!!s.over} />}
    </div>
  );
}

function Moves({ s }: { s: Session }) {
  const verbose = s.chess.history({ verbose: true });
  // A game that starts with Black to move leaves White's first cell empty.
  const h = verbose[0]?.color === "b" ? ["…", ...verbose.map((m) => m.san)] : verbose.map((m) => m.san);
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [h.length]);
  if (!verbose.length) return <p class="quiet moves-empty">Moves will appear here.</p>;
  const rows = [];
  for (let i = 0; i < h.length; i += 2) {
    rows.push(
      <li key={i}>
        <span class="no">{i / 2 + 1}</span>
        <span class={i === h.length - 1 ? "cur" : ""}>{h[i]}</span>
        <span class={i + 1 === h.length - 1 ? "cur" : ""}>{h[i + 1] ?? ""}</span>
      </li>,
    );
  }
  return <ol class="moves" ref={ref}>{rows}</ol>;
}

export function GameScreen({ s }: { s: Session }) {
  const [confirm, setConfirm] = useState<"" | "resign" | "leave">("");
  const top: Color = s.flipped ? "w" : "b";
  const bottom: Color = s.flipped ? "b" : "w";
  const lm = lastMove(s.chess);
  const ins = link.instruction;
  const played = s.chess.history().length;
  const needsConfirm = !s.over && s.kind !== "otb" && s.kind !== "puzzle" && played > 0;

  const leave = () => {
    if (s.kind === "lichess" && !s.over) s.resign?.();
    setSession(null);
  };

  // "Back" asks before leaving a running game, exactly like the arrow in the corner.
  useEffect(() => {
    enterLayer();
    backHandler.fn = () => {
      if (needsConfirm) {
        enterLayer();
        setConfirm("leave");
      } else leave();
      return true;
    };
    return () => {
      backHandler.fn = null;
    };
  });
  useEffect(() => () => leaveLayer(), []);

  return (
    <div class="game">
      <header class="gamebar">
        <button class="icon-btn" aria-label="Leave" onClick={() => (needsConfirm ? setConfirm("leave") : leave())}>
          <Icon name="back" />
        </button>
        <h1>{s.title}</h1>
        <BoardChip />
      </header>

      <div class="game-body">
        <div class="stage">
          <Player s={s} color={top} />
          <Board
            placement={placementOf(s.chess.fen())}
            flipped={s.flipped}
            lastMove={lm ? [lm.from, lm.to] : null}
            marks={link.mismatch}
            selected={link.selected}
            onSquare={connected() ? undefined : clickSquare}
          />
          <Player s={s} color={bottom} />
        </div>

        <aside class="side">
          <div class={`instruction ${ins.tone}`} role="status">
            <div class="ins-title">{ins.title || "\u00a0"}</div>
            {ins.detail && <div class="ins-detail">{ins.detail}</div>}
            {s.over && s.note && <div class="ins-detail">{s.note}</div>}
          </div>

          {link.promotion && (
            <div class="notice">
              Promote to
              <span class="row">
                {([["q", "Queen"], ["r", "Rook"], ["b", "Bishop"], ["n", "Knight"]] as const).map(([p, label]) => (
                  <button key={p} class="btn small" onClick={() => promote(p)}>{label}</button>
                ))}
              </span>
            </div>
          )}

          {s.drawOffer && !s.over && (
            <div class="notice">
              Your opponent offers a draw.
              <button class="btn small" onClick={() => s.draw?.()}>Accept</button>
            </div>
          )}

          {confirm && (
            <div class="notice">
              {confirm === "resign" ? "Resign this game?" : "Leave this game? It will be resigned."}
              <span class="row">
                <button class="btn small danger" onClick={() => { confirm === "resign" ? s.resign?.() : leave(); setConfirm(""); }}>
                  {confirm === "resign" ? "Resign" : "Leave"}
                </button>
                <button class="btn small" onClick={() => setConfirm("")}>Cancel</button>
              </span>
            </div>
          )}

          {s.kind !== "puzzle" && <Moves s={s} />}

          <div class="actions">
            {s.kind === "puzzle" && !s.over && <button class="btn" onClick={() => s.hint?.()}>Hint</button>}
            {s.kind === "puzzle" && (
              <button class={`btn ${s.over ? "primary" : ""}`} onClick={() => s.next?.()}>{s.over ? "Next puzzle" : "Skip"}</button>
            )}
            {s.takeback && !s.over && played > 0 && <button class="btn" onClick={() => s.takeback?.()}>Take back</button>}
            {s.draw && !s.over && !s.drawOffer && <button class="btn" onClick={() => s.draw?.()}>Offer draw</button>}
            {s.resign && !s.over && (
              <button class="btn" onClick={() => (s.kind === "lichess" && played < 2 ? s.resign?.() : setConfirm("resign"))}>
                {s.kind === "lichess" && played < 2 ? "Abort" : "Resign"}
              </button>
            )}
            <button class="btn" onClick={() => { s.flipped = !s.flipped; refresh(); }}>
              <Icon name="flip" size={16} /> Flip
            </button>
            {s.kind !== "puzzle" && played > 0 && <button class="btn" onClick={() => copy(pgnOf(s), "PGN copied")}>Copy PGN</button>}
            {s.over && s.again && <button class="btn primary" onClick={() => s.again?.()}>New game</button>}
            {s.over && s.kind !== "puzzle" && <button class={`btn ${s.again ? "" : "primary"}`} onClick={() => setSession(null)}>Done</button>}
          </div>

          {link.board.kind === "virtual" && link.board.placement && (
            <section class="virtual">
              <h2>Virtual board</h2>
              <p class="quiet">Stands in for a real board. Click a piece, then a square. Framed squares are its lights.</p>
              <Board placement={link.board.placement} flipped={s.flipped} leds={link.board.leds} selected={link.vSelected} onSquare={clickVirtual} coords={false} />
              <div class="actions">
                <button class="btn small" onClick={virtualMatch}>Match game</button>
                <button class="btn small" onClick={() => api.virtualSet("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR")}>Start position</button>
                {link.vSelected && <button class="btn small" onClick={virtualRemove}>Remove {link.vSelected}</button>}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
