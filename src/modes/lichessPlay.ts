// Playing on Lichess through the Board API.
import { Chess } from "chess.js";
import * as li from "../lichess";
import { game, lastMove, setSession, type Session } from "../core/session";
import { announce, beep } from "../core/sound";
import { refresh, settings, toast } from "../core/store";

export const lichess: {
  user: { id: string; username: string } | null;
  /** Text shown while a seek or challenge is being set up. */
  busy: string;
  seeking: boolean;
  rated: boolean;
  /** Challenges other players sent to this account. */
  incoming: Challenge[];
  /** A challenge this account sent and is waiting on. */
  outgoing: { id: string; to: string } | null;
} = { user: null, busy: "", seeking: false, rated: false, incoming: [], outgoing: null };

export interface Challenge {
  id: string;
  from: string;
  time: string;
  rated: boolean;
  /** False for variants the board cannot play. */
  playable: boolean;
}

let seekAbort: AbortController | null = null;
let eventAbort: AbortController | null = null;

const STATUS: Record<string, string> = {
  mate: "Checkmate", resign: "Resignation", stalemate: "Stalemate", timeout: "Opponent left",
  draw: "Draw", outoftime: "Time out", aborted: "Game aborted", noStart: "Game not started",
};

const fail = (e: unknown) => toast(String((e as Error).message ?? e));
const playingLichess = () => game.session?.kind === "lichess" && !game.session.over;

export async function initLichess(): Promise<void> {
  try {
    await li.finishLogin();
  } catch (e) {
    fail(e);
  }
  if (!li.token()) return;
  try {
    lichess.user = await li.account();
    listen();
  } catch (e) {
    fail(e);
  }
  refresh();
}

export const signIn = (): void => void li.login();

export async function useToken(t: string): Promise<void> {
  if (!t.trim()) return;
  li.setToken(t.trim());
  await initLichess();
}

export async function signOut(): Promise<void> {
  eventAbort?.abort();
  await li.logout();
  lichess.user = null;
  refresh();
}

function listen(): void {
  eventAbort?.abort();
  eventAbort = new AbortController();
  const signal = eventAbort.signal;
  void (async () => {
    while (!signal.aborted && li.token()) {
      try {
        await li.stream("/api/stream/event", (ev) => {
          if (ev.type === "challenge" && ev.challenge?.id) {
            const c = ev.challenge;
            if (c.challenger?.id === lichess.user?.id) return;
            lichess.incoming = [
              ...lichess.incoming.filter((x) => x.id !== c.id),
              {
                id: c.id,
                from: `${c.challenger?.name ?? "Someone"}${c.challenger?.rating ? ` (${c.challenger.rating})` : ""}`,
                time: c.timeControl?.show ?? "no clock",
                rated: !!c.rated,
                playable: c.variant?.key === "standard" && c.timeControl?.type === "clock",
              },
            ];
            beep(700, 150);
            return refresh();
          }
          if ((ev.type === "challengeCanceled" || ev.type === "challengeDeclined") && ev.challenge?.id) {
            lichess.incoming = lichess.incoming.filter((x) => x.id !== ev.challenge.id);
            const sent = lichess.outgoing;
            if (sent && sent.id === ev.challenge.id) {
              const to = sent.to;
              lichess.outgoing = null;
              if (ev.type === "challengeDeclined") toast(`${to} declined the challenge`);
            }
            return refresh();
          }
          if (ev.type !== "gameStart" || !ev.game?.gameId) return;
          lichess.incoming = lichess.incoming.filter((x) => x.id !== ev.game.gameId);
          if (lichess.outgoing?.id === ev.game.gameId) lichess.outgoing = null;
          if (game.session && !game.session.over) return; // never interrupt a running game
          lichess.busy = "";
          lichess.seeking = false;
          startLichessGame(ev.game.gameId);
        }, signal);
      } catch {
        /* reconnect below */
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
  })();
}

export async function seek(minutes: number, increment: number): Promise<void> {
  seekAbort?.abort();
  seekAbort = new AbortController();
  lichess.busy = `Looking for an opponent · ${minutes}+${increment}${lichess.rated ? " rated" : ""}`;
  lichess.seeking = true;
  refresh();
  try {
    await li.seek(minutes, increment, lichess.rated, seekAbort.signal);
  } catch (e) {
    if ((e as Error).name !== "AbortError") fail(e);
  }
  if (lichess.seeking) {
    lichess.seeking = false;
    lichess.busy = "";
  }
  refresh();
}

export function cancelSeek(): void {
  seekAbort?.abort();
  lichess.seeking = false;
  lichess.busy = "";
  refresh();
}

export async function playAi(level: number, minutes: number, increment: number): Promise<void> {
  lichess.busy = "Starting game";
  refresh();
  try {
    const color = settings.color === "r" ? "random" : settings.color === "w" ? "white" : "black";
    const g = await li.challengeAi(level, minutes, increment, color);
    lichess.busy = "";
    if (g.id && !playingLichess()) startLichessGame(g.id);
  } catch (e) {
    lichess.busy = "";
    fail(e);
  }
  refresh();
}

export async function challengeFriend(username: string, minutes: number, increment: number): Promise<void> {
  const to = username.trim();
  if (!to) return;
  try {
    const color = settings.color === "r" ? "random" : settings.color === "w" ? "white" : "black";
    const c = await li.challengeUser(to, minutes, increment, lichess.rated, color);
    lichess.outgoing = { id: c.id, to };
  } catch (e) {
    fail(e);
  }
  refresh();
}

export async function cancelChallenge(): Promise<void> {
  const out = lichess.outgoing;
  lichess.outgoing = null;
  refresh();
  if (out) await li.challengeReply(out.id, "cancel").catch(() => {});
}

export async function answerChallenge(id: string, accept: boolean): Promise<void> {
  lichess.incoming = lichess.incoming.filter((x) => x.id !== id);
  refresh();
  await li.challengeReply(id, accept ? "accept" : "decline").catch(fail);
}

export async function resume(): Promise<void> {
  try {
    const games = await li.playing();
    if (games.length) startLichessGame(games[0].gameId);
    else toast("No game in progress");
  } catch (e) {
    fail(e);
  }
}

export function startLichessGame(gameId: string): void {
  const me = lichess.user?.id;
  let initialFen = "startpos";
  const abort = new AbortController();
  /** A move sent to Lichess that its stream has not confirmed yet. */
  let pending: { uci: string; base: number; at: number } | null = null;
  const s: Session = {
    kind: "lichess",
    title: "Lichess",
    chess: new Chess(),
    userColor: "w",
    flipped: false,
    over: null,
    note: "Loading game",
    names: { w: "White", b: "Black" },
    onUserMove(m) {
      if (pending) return; // one move at a time; wait for Lichess to confirm the last one
      const uci = m.from + m.to + (m.promotion ?? "");
      const sentFrom = s.chess;
      const mine = { uci, base: s.chess.history().length, at: Date.now() };
      pending = mine;
      s.chess.move(m);
      beep();
      refresh();
      li.move(gameId, uci).catch((e) => {
        if (pending !== mine) return; // the stream already settled it
        pending = null;
        // Take the move back only if the position is still the one it was played in.
        if (s.chess === sentFrom && s.chess.history().length === mine.base + 1) s.chess.undo();
        fail(e);
        refresh();
      });
    },
    resign() {
      li.action(gameId, s.chess.history().length < 2 ? "abort" : "resign").catch(fail);
    },
    draw() {
      li.action(gameId, "draw/yes").then(() => toast(s.drawOffer ? "Draw accepted" : "Draw offer sent")).catch(fail);
    },
    dispose: () => abort.abort(),
  };

  const apply = (st: any) => {
    const c = initialFen === "startpos" ? new Chess() : new Chess(initialFen);
    const castle: Record<string, string> = { e1h1: "e1g1", e1a1: "e1c1", e8h8: "e8g8", e8a8: "e8c8" };
    for (const u of String(st.moves ?? "").split(" ").filter(Boolean)) {
      try {
        c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      } catch {
        const alt = castle[u];
        if (alt) c.move({ from: alt.slice(0, 2), to: alt.slice(2, 4) });
      }
    }
    if (pending) {
      if (c.history().length > pending.base || Date.now() - pending.at > 10000) pending = null;
      else {
        // An older state (a clock update, a draw offer) arrived before the confirmation:
        // keep showing the move that is on its way.
        try {
          c.move({ from: pending.uci.slice(0, 2), to: pending.uci.slice(2, 4), promotion: pending.uci[4] });
        } catch {
          pending = null;
        }
      }
    }
    const grew = c.history().length > s.chess.history().length;
    s.chess = c;
    if (grew && c.turn() === s.userColor) announce(lastMove(c));
    const running = st.status === "started" && c.history().length >= 2 ? c.turn() : null;
    s.clock = { w: st.wtime, b: st.btime, running, at: Date.now() };
    s.drawOffer = s.userColor === "w" ? !!st.bdraw : !!st.wdraw;
    if (st.status !== "started" && st.status !== "created" && !s.over) {
      const who = st.winner ? (st.winner === "white" ? "White wins" : "Black wins") : "";
      s.over = [STATUS[st.status] ?? st.status, who].filter(Boolean).join(". ");
      beep(330, 300);
    }
    s.note = "";
    refresh();
  };

  const player = (p: any) =>
    p?.aiLevel ? `Lichess AI level ${p.aiLevel}` : `${p?.name ?? "Opponent"}${p?.rating ? ` (${p.rating})` : ""}`;

  const onEvent = (ev: any) => {
    if (ev.type === "gameFull") {
      initialFen = ev.initialFen ?? "startpos";
      s.userColor = ev.black?.id === me ? "b" : "w";
      s.flipped = s.userColor === "b";
      s.names = { w: player(ev.white), b: player(ev.black) };
      s.title = ["Lichess", ev.speed, ev.rated ? "rated" : "casual"].filter(Boolean).join(" · ");
      apply(ev.state);
    } else if (ev.type === "gameState") apply(ev);
    else if (ev.type === "opponentGone") {
      s.note = ev.gone ? "Your opponent left the game" : "";
      refresh();
    }
  };
  // The stream ends when the network drops (common on phones). Lichess sends the whole
  // game again on reconnect, so keep reopening it until the game is over.
  void (async () => {
    let failures = 0;
    while (!abort.signal.aborted && !s.over) {
      try {
        await li.stream(`/api/board/game/stream/${gameId}`, (ev) => {
          failures = 0;
          onEvent(ev);
        }, abort.signal);
      } catch (e) {
        if (abort.signal.aborted) return;
        if (!li.token()) {
          s.note = "Signed out of Lichess";
          fail(e);
          return refresh();
        }
        failures++;
      }
      if (abort.signal.aborted || s.over) return;
      if (failures >= 2) {
        s.note = "Connection to Lichess lost. Reconnecting";
        refresh();
      }
      await new Promise((r) => setTimeout(r, Math.min(8000, 1000 + failures * 1500)));
    }
  })();

  setSession(s);
}
