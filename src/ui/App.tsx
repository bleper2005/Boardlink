import { useEffect, useReducer } from "preact/hooks";
import { game } from "../core/session";
import { go, subscribe, ui, type Page } from "../core/store";
import { GameScreen } from "./GameScreen";
import { Icon } from "./Icon";
import { PlayPage } from "./PlayPage";
import { AnalysisPage, BoardPage, GamesPage, PuzzlesPage, SettingsPage } from "./pages";
import { BoardChip } from "./shared";

const NAV: [Page, string][] = [
  ["play", "Play"],
  ["puzzles", "Puzzles"],
  ["analysis", "Analysis"],
  ["games", "Games"],
  ["board", "Board"],
  ["settings", "Settings"],
];

const PAGES: Record<Page, () => preact.JSX.Element> = {
  play: PlayPage,
  puzzles: PuzzlesPage,
  analysis: AnalysisPage,
  games: GamesPage,
  board: BoardPage,
  settings: SettingsPage,
};

export function App() {
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => subscribe(() => force(0)), []);

  const s = game.session;
  const Current = PAGES[ui.page];
  return (
    <>
      {s ? (
        <GameScreen key={s.kind + s.title} s={s} />
      ) : (
        <div class="shell">
          <nav class="nav">
            <div class="brand">Boardlink</div>
            {NAV.map(([id, label]) => (
              <button key={id} class={`nav-item ${ui.page === id ? "on" : ""}`} onClick={() => go(id)} aria-current={ui.page === id ? "page" : undefined}>
                <Icon name={id} />
                <span>{label}</span>
              </button>
            ))}
            <div class="nav-foot"><BoardChip /></div>
          </nav>
          <main class="content">
            <div class="topbar"><span class="brand">Boardlink</span><BoardChip /></div>
            <Current />
          </main>
        </div>
      )}
      {ui.toast && <div class="toast" role="status">{ui.toast}</div>}
    </>
  );
}
