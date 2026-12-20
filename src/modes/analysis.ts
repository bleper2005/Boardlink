// Engine evaluation of whatever position is on the board.
import { Chess } from "chess.js";
import { ENGINES, Engine } from "../engine";
import { expand } from "../sync";
import { START, connected, link } from "../core/link";
import { game } from "../core/session";
import { hooks, refresh, ui } from "../core/store";

export const analysis: {
  turn: "w" | "b";
  fen: string;
  score: string;
  depth: number;
  line: string;
} = { turn: "w", fen: "", score: "", depth: 0, line: "" };

let engine: Engine | null = null;

export function analysisPlacement(): string {
  return connected() && link.board.placement ? link.board.placement : START;
}

function currentFen(): string | null {
  const placement = analysisPlacement();
  if (placement.includes("?")) return null;
  const cells = expand(placement);
  if (cells.filter((c) => c === "K").length !== 1 || cells.filter((c) => c === "k").length !== 1) return null;
  let castle = "";
  if (cells[4] === "K" && cells[7] === "R") castle += "K";
  if (cells[4] === "K" && cells[0] === "R") castle += "Q";
  if (cells[60] === "k" && cells[63] === "r") castle += "k";
  if (cells[60] === "k" && cells[56] === "r") castle += "q";
  const fen = `${placement} ${analysis.turn} ${castle || "-"} - 0 1`;
  try {
    const c = new Chess(fen);
    // The side that just moved cannot be left in check.
    const other = analysis.turn === "w" ? "k" : "K";
    const k = cells.indexOf(other);
    const sq = "abcdefgh"[k % 8] + (Math.floor(k / 8) + 1);
    if (c.isAttacked(sq as never, analysis.turn)) return null;
    return fen;
  } catch {
    return null;
  }
}

hooks.push(() => {
  if (ui.page !== "analysis" || game.session) {
    engine?.dispose();
    engine = null;
    analysis.fen = "";
    return;
  }
  const fen = currentFen();
  if ((fen ?? "") === analysis.fen) return;
  analysis.fen = fen ?? "";
  analysis.score = "";
  analysis.line = "";
  analysis.depth = 0;
  if (!fen) {
    engine?.dispose();
    engine = null;
    return;
  }
  const pos = new Chess(fen);
  if (pos.isCheckmate() || pos.isStalemate()) {
    analysis.score = pos.isCheckmate() ? "Checkmate" : "Stalemate";
    void engine?.analyse(fen, () => {});
    return;
  }
  engine ??= new Engine(ENGINES[0]);
  void engine.analyse(fen, (i) => {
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
    analysis.score = i.score;
    analysis.depth = i.depth;
    analysis.line = san.join(" ");
    refresh();
  });
});
