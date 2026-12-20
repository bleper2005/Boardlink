// Puzzles, Analysis, Games, Board and Settings pages.
import { Chess } from "chess.js";
import { useEffect, useRef, useState } from "preact/hooks";
import * as api from "../api";
import { ENGINES, Engine } from "../engine";
import { placementOf } from "../sync";
import { clickVirtual, connect, connectSerial, connected, disconnect, link, loadDrivers, scan, testLights, virtualRemove } from "../core/link";
import { copy, deleteGame, exportText, importPgn, library, refresh, saveSettings, settings, toast, type SavedGame } from "../core/store";
import { analysis, analysisPlacement } from "../modes/analysis";
import { startComputerGame } from "../modes/local";
import { puzzleStats, startPuzzle } from "../modes/puzzle";
import { Board } from "./Board";
import { Field, PageHead, Seg, Toggle } from "./shared";


export function PuzzlesPage() {
  return (
    <div class="page">
      <PageHead title="Puzzles" sub="Tactics on your real board. The lights show where the pieces go, then you find the move." />
      <div class="block">
        <div class="stats">
          <div><b>{settings.puzzleRating}</b><span>Rating</span></div>
          <div><b>{puzzleStats.solved}</b><span>Solved</span></div>
          <div><b>{puzzleStats.streak}</b><span>In a row</span></div>
        </div>
        <button class="btn primary big" onClick={() => startPuzzle()}>Solve a puzzle</button>
        <p class="quiet">Puzzles are picked near your rating. Using a hint counts as a miss.</p>
      </div>
    </div>
  );
}

export function AnalysisPage() {
  const virtual = link.board.kind === "virtual";
  return (
    <div class="page wide">
      <PageHead title="Analysis" sub="Put any position on the board to see what Stockfish thinks of it." />
      <div class="split">
        <div class="stage">
          <Board
            placement={analysisPlacement()}
            leds={virtual ? link.board.leds : undefined}
            selected={virtual ? link.vSelected : null}
            onSquare={virtual ? clickVirtual : undefined}
          />
        </div>
        <div class="block">
          <Field label="Side to move">
            <Seg value={analysis.turn} options={[["w", "White"], ["b", "Black"]]} onChange={(v) => { analysis.turn = v; refresh(); }} />
          </Field>
          {!analysis.fen ? (
            <p class="quiet">This position is not legal. Check both kings and whose move it is.</p>
          ) : !analysis.score ? (
            <p class="quiet">Thinking…</p>
          ) : (
            <div>
              <div class="eval">{analysis.score}</div>
              {analysis.depth > 0 && <p class="quiet">Depth {analysis.depth}. Positive means White is better.</p>}
              <p class="line">{analysis.line}</p>
            </div>
          )}
          <div class="actions">
            <button class="btn" disabled={!analysis.fen} onClick={() => copy(analysis.fen, "FEN copied")}>Copy FEN</button>
            <button class="btn" disabled={!analysis.fen || analysis.depth === 0} onClick={() => startComputerGame(analysis.fen)}>Play from here</button>
            {virtual && link.vSelected && <button class="btn" onClick={virtualRemove}>Remove {link.vSelected}</button>}
          </div>
          {!connected() && <p class="quiet">Connect a board to analyse your own positions.</p>}
          {virtual && <p class="quiet">Virtual board: click a piece, then a square.</p>}
        </div>
      </div>
    </div>
  );
}

function Replay({ g, onClose }: { g: SavedGame; onClose: () => void }) {
  const [ply, setPly] = useState(0);
  const chess = new Chess();
  try {
    chess.loadPgn(g.pgn);
  } catch {
    /* show the start position */
  }
  const moves = chess.history({ verbose: true });
  const at = Math.min(ply, moves.length);
  const fen = at === 0 ? (moves[0]?.before ?? chess.fen()) : moves[at - 1].after;
  const placement = placementOf(fen);
  const blackFirst = moves[0]?.color === "b";
  const [review, setReview] = useState(false);
  const [info, setInfo] = useState<{ fen: string; score: string; line: string; depth: number } | null>(null);
  const engineRef = useRef<Engine | null>(null);
  useEffect(() => {
    if (!review) {
      engineRef.current?.dispose();
      engineRef.current = null;
      return;
    }
    const pos = new Chess(fen);
    if (pos.isGameOver()) return setInfo({ fen, score: pos.isCheckmate() ? "Checkmate" : "Draw", line: "", depth: 0 });
    engineRef.current ??= new Engine(ENGINES[0]);
    void engineRef.current.analyse(fen, (i) => {
      const c = new Chess(fen);
      const san: string[] = [];
      for (const u of i.pv.slice(0, 6)) {
        try {
          san.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
        } catch {
          break;
        }
      }
      setInfo({ fen, score: i.score, line: san.join(" "), depth: i.depth });
    });
  }, [fen, review]);
  useEffect(() => () => engineRef.current?.dispose(), []);
  const last = at > 0 ? ([moves[at - 1].from, moves[at - 1].to] as [string, string]) : null;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setPly((p) => Math.min(p + 1, moves.length));
      if (e.key === "ArrowLeft") setPly((p) => Math.max(p - 1, 0));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [moves.length]);

  return (
    <div class="split">
      <div class="stage">
        <Board placement={placement} lastMove={last} />
      </div>
      <div class="block">
        <h3>{g.white} – {g.black}</h3>
        <p class="quiet">{g.date} · {g.title} · {g.result}</p>
        <div class="row">
          <button class="btn" onClick={() => setPly(0)}>Start</button>
          <button class="btn" onClick={() => setPly(Math.max(at - 1, 0))}>Back</button>
          <button class="btn" onClick={() => setPly(Math.min(at + 1, moves.length))}>Forward</button>
          <button class="btn" onClick={() => setPly(moves.length)}>End</button>
        </div>
        <div class="row">
          <Toggle label="Engine evaluation" checked={review} onChange={setReview} />
        </div>
        {review && (
          <p class="eval-line">
            {info && info.fen === fen ? (
              <>
                <b>{info.score}</b>
                {info.depth > 0 && <span class="quiet"> depth {info.depth}</span>}
                {info.line && <span> · best: {info.line}</span>}
              </>
            ) : (
              <span class="quiet">Thinking…</span>
            )}
          </p>
        )}
        <ol class="moves tall">
          {Array.from({ length: Math.ceil((moves.length + (blackFirst ? 1 : 0)) / 2) }, (_, i) => {
            // With Black to move first, White's first cell stays empty.
            const w = i * 2 - (blackFirst ? 1 : 0);
            const b = w + 1;
            return (
              <li key={i}>
                <span class="no">{i + 1}</span>
                {w < 0 ? <span>…</span> : <span class={`pick ${at === w + 1 ? "cur" : ""}`} onClick={() => setPly(w + 1)}>{moves[w].san}</span>}
                <span class={`pick ${at === b + 1 ? "cur" : ""}`} onClick={() => moves[b] && setPly(b + 1)}>{moves[b]?.san ?? ""}</span>
              </li>
            );
          })}
        </ol>
        <div class="actions">
          <button class="btn" onClick={() => copy(g.pgn, "PGN copied")}>Copy PGN</button>
          <button class="btn danger" onClick={() => { deleteGame(g.id); onClose(); }}>Delete</button>
          <button class="btn" onClick={onClose}>Back to list</button>
        </div>
      </div>
    </div>
  );
}

function GameTools() {
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const add = async (pgn: string) => {
    const n = await importPgn(pgn);
    toast(n ? `Added ${n} game${n === 1 ? "" : "s"}` : "No games found in that text");
    if (n) {
      setText("");
      setPasting(false);
    }
  };
  return (
    <div class="block">
      <div class="actions">
        <button class="btn" disabled={!library.games.length} onClick={() => exportText("boardlink-games.pgn", library.games.map((g) => g.pgn).join("\n\n") + "\n")}>
          Export all as PGN
        </button>
        <label class="btn">
          Import PGN file
          <input type="file" accept=".pgn,text/plain" hidden onChange={async (e) => {
            const input = e.target as HTMLInputElement;
            const file = input.files?.[0];
            if (file) await add(await file.text());
            input.value = "";
          }} />
        </label>
        <button class="btn" onClick={() => setPasting(!pasting)}>Paste PGN</button>
      </div>
      {pasting && (
        <>
          <textarea rows={6} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} placeholder="1. e4 e5 2. Nf3 …" spellcheck={false} />
          <button class="btn primary" disabled={!text.trim()} onClick={() => add(text)}>Add</button>
        </>
      )}
    </div>
  );
}

export function GamesPage() {
  const [open, setOpen] = useState<number | null>(null);
  const g = library.games.find((x) => x.id === open);
  if (g) {
    return (
      <div class="page wide">
        <PageHead title="Games" />
        <Replay key={g.id} g={g} onClose={() => setOpen(null)} />
      </div>
    );
  }
  return (
    <div class="page">
      <PageHead title="Games" sub="Games you finish are kept here, on this device." />
      {!library.games.length ? (
        <div class="block"><p class="quiet">Nothing yet. Your first finished game will show up here.</p></div>
      ) : (
        <ul class="list">
          {library.games.map((x) => (
            <li key={x.id}>
              <button class="list-row" onClick={() => setOpen(x.id)}>
                <span>
                  <b>{x.white} – {x.black}</b>
                  <span class="quiet block">{x.date} · {x.title} · {x.moves} moves</span>
                </span>
                <span class="result">{x.result}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <GameTools />
    </div>
  );
}

export function BoardPage() {
  const [bleDriver, setBleDriver] = useState("");
  const [port, setPort] = useState("");
  const [serialDriver, setSerialDriver] = useState("");
  useEffect(() => {
    void loadDrivers();
  }, []);

  const b = link.board;
  const ble = link.drivers.filter((d) => d.transport === "ble");
  const serial = link.drivers.filter((d) => d.transport === "serial");

  if (connected()) {
    return (
      <div class="page wide">
        <PageHead title="Board" />
        <div class="split">
          <div class="stage">
            {b.placement ? (
              <Board placement={b.placement} leds={b.leds} selected={b.kind === "virtual" ? link.vSelected : null} onSquare={b.kind === "virtual" ? clickVirtual : undefined} />
            ) : (
              <div class="block"><p class="quiet">Waiting for the board to report its pieces…</p></div>
            )}
          </div>
          <div class="block">
            <h3>{b.name}</h3>
            <p class="quiet">
              Connected{b.battery != null ? ` · battery ${b.battery}%${b.charging ? ", charging" : ""}` : ""}
            </p>
            {b.info && <p class="quiet">{b.info}</p>}
            {b.caps?.experimental && <p class="warn">Support for this board is new and untested. Please report how it behaves.</p>}
            <p class="quiet">The picture shows what the board senses right now. If it matches your pieces, everything is set.</p>
            <div class="actions">
              {b.caps?.leds !== "none" && <button class="btn" onClick={testLights}>Test lights</button>}
              <button class="btn" onClick={disconnect}>Disconnect</button>
            </div>
            {b.kind !== "virtual" && (
              <details>
                <summary>Something not right?</summary>
                <ul class="bullets">
                  <li>Picture empty or wrong: lift one piece and put it back. If nothing changes, turn the board off and on, then connect again.</li>
                  <li>Lights on the wrong squares, or pieces mirrored: please report it. It means this board model differs from the ones Boardlink knows.</li>
                  <li>Moves register too early while sliding a piece: set Move confirmation to Careful in Settings.</li>
                </ul>
                <p class="quiet">A report helps most with the diagnostics attached. They contain the board's name and its recent Bluetooth messages, nothing else.</p>
                <button class="btn small" onClick={async () => copy(await api.diagnostics(), "Diagnostics copied. Paste them into your report.")}>Copy diagnostics</button>
              </details>
            )}
          </div>
        </div>
      </div>
    );
  }

  const known = link.scan.found.filter((f) => f.driver);
  const other = link.scan.found.filter((f) => !f.driver);
  return (
    <div class="page">
      <PageHead title="Board" sub="Turn your board on and close the manufacturer's app. A board talks to one app at a time. On a computer, a Chessnut board can also be plugged in with its USB cable." />
      <div class="block">
        <div class="row">
          <button class="btn primary big" disabled={link.scan.busy} onClick={scan}>{link.scan.busy ? "Scanning…" : "Scan for boards"}</button>
        </div>
        {link.scan.error && <p class="warn">{link.scan.error}</p>}
        {b.info && <p class="warn">{b.info}</p>}
        {(link.scan.error || b.info) && api.inApp && (
          <button class="btn small" onClick={async () => copy(await api.diagnostics(), "Diagnostics copied. Paste them into your report.")}>Copy diagnostics</button>
        )}
        {known.length > 0 && (
          <ul class="list plain">
            {known.map((f) => (
              <li key={f.address} class="list-row static">
                <span><b>{f.name}</b></span>
                <button class="btn primary" onClick={() => connect(f, f.driver!)}>Connect</button>
              </li>
            ))}
          </ul>
        )}
        {!link.scan.busy && link.scan.found.length > 0 && !known.length && <p class="quiet">No supported board found nearby.</p>}
        {other.length > 0 && (
          <details>
            <summary>Other Bluetooth devices ({other.length})</summary>
            <p class="quiet">If your board shows up under another name, choose its type and connect.</p>
            <select value={bleDriver || ble[0]?.id} onChange={(e) => setBleDriver((e.target as HTMLSelectElement).value)}>
              {ble.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <ul class="list plain">
              {other.map((f) => (
                <li key={f.address} class="list-row static">
                  <span>{f.name}</span>
                  <button class="btn small" onClick={() => connect(f, bleDriver || ble[0]?.id)}>Connect</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {api.inApp && serial.length > 0 && (
        <div class="block">
          <h3>USB boards</h3>
          <p class="quiet">DGT and Certabo boards connect through a serial port.</p>
          {link.ports.length ? (
            <div class="row">
              <select value={port || link.ports[0]} onChange={(e) => setPort((e.target as HTMLSelectElement).value)}>
                {link.ports.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={serialDriver || serial[0].id} onChange={(e) => setSerialDriver((e.target as HTMLSelectElement).value)}>
                {serial.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <button class="btn primary" onClick={() => connectSerial(port || link.ports[0], serialDriver || serial[0].id)}>Connect</button>
            </div>
          ) : (
            <p class="quiet">No serial port found. Plug the board in, then refresh.</p>
          )}
          <button class="btn small" onClick={loadDrivers}>Refresh ports</button>
        </div>
      )}

      <div class="block">
        <div class="block-head">
          <div>
            <h3>No board yet?</h3>
            <p class="quiet">The virtual board behaves like a real one, on screen. Good for trying things out.</p>
          </div>
          <button class="btn" onClick={() => api.connectVirtual()}>Use virtual board</button>
        </div>
      </div>

      <div class="block">
        <h3>Supported boards</h3>
        <ul class="bullets">
          {link.drivers.map((d) => <li key={d.id}>{d.name}{d.experimental ? " (untested)" : ""}</li>)}
        </ul>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const set = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) => {
    settings[k] = v;
    saveSettings();
  };
  return (
    <div class="page">
      <PageHead title="Settings" />
      <div class="block">
        <Toggle label="Move sound" checked={settings.sound} onChange={(v) => set("sound", v)} />
        <Toggle label="Say moves out loud" hint="Reads your opponent's move so you don't need to look at the screen." checked={settings.speak} onChange={(v) => set("speak", v)} />
        <Field label="Move confirmation">
          <Seg value={settings.moveDelay} options={[[300, "Fast"], [500, "Normal"], [900, "Careful"]]} onChange={(v) => { set("moveDelay", v); void api.setMoveDelay(v); }} />
          <span class="quiet">How long a piece must rest on its square before the move counts. Choose Careful if moves register while you are still sliding a piece.</span>
        </Field>
        <Toggle label="Reconnect to my board" hint="Looks for the last board when the app starts or the connection drops." checked={settings.autoConnect} onChange={(v) => set("autoConnect", v)} />
      </div>
      <div class="block">
        <Field label="Appearance">
          <Seg value={settings.theme} options={[["system", "System"], ["light", "Light"], ["dark", "Dark"]]} onChange={(v) => set("theme", v)} />
        </Field>
        <Field label="Board colours">
          <Seg value={settings.boardTheme} options={[["green", "Green"], ["brown", "Wood"], ["slate", "Slate"]]} onChange={(v) => set("boardTheme", v)} />
        </Field>
        <Field label="Pieces">
          <Seg value={settings.pieceSet} options={[["cburnett", "Classic"], ["chessnut", "Modern"]]} onChange={(v) => set("pieceSet", v)} />
        </Field>
        <div class="preview"><Board placement="r1bqk2r/8/8/8/8/8/8/R1BQK2R" coords={false} /></div>
      </div>
      <div class="block">
        <h3>Playing on the board</h3>
        <ul class="bullets">
          <li><b>Your move:</b> just make it. It counts once the piece has rested on its square for a moment.</li>
          <li><b>Their move:</b> the lit squares show it. Move the piece for them and the lights go out.</li>
          <li><b>Captures:</b> take the captured piece off, then place yours. Either order works.</li>
          <li><b>Castling:</b> move the king first, then the rook.</li>
          <li><b>Promotion:</b> push the pawn to the last rank for a queen. For another piece, put that piece on the square instead of the pawn.</li>
          <li><b>Take back</b> (engine and over-the-board games): put the pieces back where they were before your last move.</li>
          <li><b>Lights stay on?</b> They mark squares that differ from the game. Compare the board with the screen.</li>
        </ul>
      </div>
      <div class="block">
        <h3>About</h3>
        <p class="quiet">
          Boardlink 1.1. Free software under the GPL-3.0 licence. It only relays the moves you make on your board and never
          helps you during online games.
        </p>
        <p class="quiet">Source code, help and bug reports: github.com/bleper2005/Boardlink</p>
      </div>
    </div>
  );
}
