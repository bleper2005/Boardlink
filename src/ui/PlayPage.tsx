import { useState } from "preact/hooks";
import * as api from "../api";
import { ENGINES } from "../engine";
import { connected } from "../core/link";
import { go, saveSettings, settings } from "../core/store";
import { startComputerGame, startOtbGame } from "../modes/local";
import { cancelSeek, lichess, playAi, resume, seek, signIn, signOut, useToken } from "../modes/lichessPlay";
import { Field, PageHead, Seg } from "./shared";

const TIME_CONTROLS: [number, number][] = [[10, 0], [10, 5], [15, 10], [30, 0], [30, 20]];
const AI_TIMES: [string, string][] = [["5,3", "5+3"], ["10,0", "10+0"], ["15,10", "15+10"], ["30,0", "30+0"]];

const CLOCKS: [string, string][] = [["", "No clock"], ["5+3", "5+3"], ["10+0", "10+0"], ["15+10", "15+10"], ["30+0", "30+0"]];

function ClockField() {
  return (
    <Field label="Clock">
      <Seg value={settings.clock} options={CLOCKS} onChange={(v) => { settings.clock = v; saveSettings(); }} />
    </Field>
  );
}

function Lichess() {
  const [token, setToken] = useState("");
  const [aiLevel, setAiLevel] = useState(3);
  const [aiTime, setAiTime] = useState("10,0");

  if (!lichess.user) {
    return (
      <div class="block">
        <div class="block-head">
          <div>
            <h3>Lichess</h3>
            <p class="quiet">Pairing, the Lichess AI and friend challenges through the official board API.</p>
          </div>
          <button class="btn primary" onClick={signIn}>Sign in</button>
        </div>
        <details>
          <summary>Use an API token instead</summary>
          <p class="quiet">Create a token with the “board:play” permission on lichess.org under Preferences → API access tokens.</p>
          <div class="row">
            <input value={token} onInput={(e) => setToken((e.target as HTMLInputElement).value)} placeholder="lip_…" autocomplete="off" />
            <button class="btn" onClick={() => useToken(token)}>Use token</button>
          </div>
        </details>
      </div>
    );
  }

  const [m, i] = aiTime.split(",").map(Number);
  return (
    <div class="block">
      <div class="block-head">
        <div>
          <h3>Lichess</h3>
          <p class="quiet">Signed in as {lichess.user.username}</p>
        </div>
        <button class="btn small" onClick={signOut}>Sign out</button>
      </div>

      {lichess.busy && (
        <div class="notice">
          {lichess.busy}
          {lichess.seeking && <button class="btn small" onClick={cancelSeek}>Cancel</button>}
        </div>
      )}

      <Field label="Find an opponent">
        <div class="row">
          {TIME_CONTROLS.map(([min, inc]) => (
            <button key={`${min}+${inc}`} class="btn tc" disabled={lichess.seeking} onClick={() => seek(min, inc)}>
              {min}+{inc}
            </button>
          ))}
        </div>
        <label class="inline">
          <input type="checkbox" checked={lichess.rated} onChange={(e) => { lichess.rated = (e.target as HTMLInputElement).checked; }} /> Rated
        </label>
        <p class="quiet">Lichess only pairs boards at rapid and slower speeds.</p>
      </Field>

      <Field label="Play the Lichess AI">
        <div class="row">
          <select value={aiLevel} onChange={(e) => setAiLevel(Number((e.target as HTMLSelectElement).value))}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((l) => <option key={l} value={l}>Level {l}</option>)}
          </select>
          <select value={aiTime} onChange={(e) => setAiTime((e.target as HTMLSelectElement).value)}>
            {AI_TIMES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
          <button class="btn primary" onClick={() => playAi(aiLevel, m, i)}>Play</button>
        </div>
      </Field>

      <div class="row">
        <button class="btn" onClick={resume}>Resume a game in progress</button>
      </div>
      <p class="quiet">Challenges you accept on lichess.org open here by themselves.</p>
    </div>
  );
}

export function PlayPage() {
  const info = ENGINES.find((e) => e.id === settings.engine) ?? ENGINES[0];
  const level = Math.min(settings.level, info.levels.length - 1);

  return (
    <div class="page">
      <PageHead title="Play" />

      {!connected() && (
        <div class="notice">
          No board connected. You can still play on screen.
          <button class="btn small" onClick={() => go("board")}>Connect a board</button>
        </div>
      )}

      <section>
        <h2>Online</h2>
        <div class="block">
          <div class="block-head">
            <div>
              <h3>Chess.com</h3>
              <p class="quiet">Opens the full site. Start any game there and your board plays the moves.</p>
            </div>
            <span class="row">
              <button class="btn primary" onClick={() => api.openSite("chesscom")}>Play online</button>
              <button class="btn" onClick={() => api.openSite("chesscom-computer")}>Bots</button>
            </span>
          </div>
          <details>
            <summary>Sign-in help</summary>
            <p class="quiet">
              Sign in with your chess.com username and password. Google blocks its own sign-in button inside apps, so if your
              account uses Google, add a password first on chess.com under Settings → Account.
            </p>
          </details>
        </div>
        <Lichess />
      </section>

      <section>
        <h2>Computer</h2>
        <div class="block">
          <div class="engines">
            {ENGINES.map((e) => (
              <button key={e.id} class={`engine ${e.id === info.id ? "on" : ""}`} onClick={() => { settings.engine = e.id; saveSettings(); }}>
                <b>{e.name}</b>
                <span>{e.about}</span>
              </button>
            ))}
          </div>
          <Field label="Strength">
            <Seg value={level} options={info.levels.map((l, i) => [i, l.name] as [number, string])} onChange={(v) => { settings.level = v; saveSettings(); }} />
            {info.levels[level].elo && <p class="quiet">About {info.levels[level].elo} rating.</p>}
          </Field>
          <Field label="You play">
            <Seg value={settings.color} options={[["w", "White"], ["b", "Black"], ["r", "Random"]]} onChange={(v) => { settings.color = v; saveSettings(); }} />
          </Field>
          <ClockField />
          <button class="btn primary big" onClick={startComputerGame}>Start game</button>
        </div>
      </section>

      <section>
        <h2>Two players</h2>
        <div class="block">
          <div class="block-head">
            <div>
              <h3>Over the board</h3>
              <p class="quiet">Play a friend on the board. Every move is recorded and saved to Games.</p>
            </div>
            <button class="btn primary" onClick={startOtbGame}>Start recording</button>
          </div>
          <ClockField />
        </div>
      </section>
    </div>
  );
}
