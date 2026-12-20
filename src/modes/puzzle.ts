// Lichess puzzles (CC0) solved on the physical board.
import { Chess } from "chess.js";
import { game, lastMove, setSession, type Session } from "../core/session";
import { announce, beep } from "../core/sound";
import { refresh, saveSettings, settings, toast } from "../core/store";

type Puzzle = [id: string, fen: string, moves: string, rating: number, themes: string];
let puzzles: Puzzle[] | null = null;

export const puzzleStats: { solved: number; streak: number } = JSON.parse(
  localStorage.getItem("puzzleStats") ?? '{"solved":0,"streak":0}',
);

export async function startPuzzle(): Promise<void> {
  try {
    puzzles ??= (await (await fetch("/data/puzzles.json")).json()) as Puzzle[];
  } catch {
    return toast("Could not load puzzles");
  }
  const near = puzzles.filter((p) => Math.abs(p[3] - settings.puzzleRating) <= 120);
  const pool = near.length ? near : puzzles;
  const [id, fen, line, rating, themes] = pool[Math.floor(Math.random() * pool.length)];
  const solution = line.split(" ");
  const chess = new Chess(fen);
  const play = (uci: string) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  play(solution[0]);
  const color = chess.turn();
  const side = color === "w" ? "White" : "Black";
  let step = 1;
  let failed = false;
  let hints = 0;

  const finish = () => {
    const delta = failed ? -12 : Math.round(8 + Math.max(-6, Math.min(12, (rating - settings.puzzleRating) / 20)));
    settings.puzzleRating = Math.max(400, settings.puzzleRating + delta);
    puzzleStats.solved += failed ? 0 : 1;
    puzzleStats.streak = failed ? 0 : puzzleStats.streak + 1;
    localStorage.setItem("puzzleStats", JSON.stringify(puzzleStats));
    s.over = failed ? "Solved with help" : "Solved";
    s.note = `Puzzle rating ${settings.puzzleRating} (${delta >= 0 ? "+" : ""}${delta})`;
    beep(880, 200);
    saveSettings();
  };

  const s: Session = {
    kind: "puzzle",
    title: `Puzzle · ${rating}`,
    chess,
    userColor: color,
    flipped: color === "b",
    over: null,
    note: `Find the best move for ${side}`,
    names: { w: color === "w" ? "You" : "Puzzle", b: color === "b" ? "You" : "Puzzle" },
    onUserMove(m) {
      const uci = m.from + m.to + (m.promotion ?? "");
      const right = uci === solution[step] || (themes.includes("mate") && m.san.includes("#"));
      if (!right) {
        failed = true;
        beep(220, 250);
        s.note = `${m.san} is not the move. Put the piece back and try again.`;
        return refresh();
      }
      chess.move(m);
      beep();
      step++;
      hints = 0;
      if (step >= solution.length || chess.isGameOver()) {
        finish();
        return refresh();
      }
      s.note = "Correct. Keep going.";
      refresh();
      const reply = solution[step];
      setTimeout(() => {
        if (game.session !== s) return;
        play(reply);
        step++;
        announce(lastMove(chess));
        if (step >= solution.length) finish();
        refresh();
      }, 500);
    },
    hint() {
      const next = solution[step];
      if (!next || s.over) return;
      failed = true;
      hints++;
      s.note = hints === 1 ? `Hint: move the piece on ${next.slice(0, 2)}` : `Answer: ${next.slice(0, 2)} → ${next.slice(2, 4)}`;
      refresh();
    },
    next: () => void startPuzzle(),
    dispose() {},
  };
  void id;
  setSession(s);
}
