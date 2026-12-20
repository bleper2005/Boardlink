import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { diffSquares, findMove, placementOf, syncStep } from "./sync";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

describe("sync", () => {
  it("is synced at the start", () => {
    expect(syncStep(new Chess(), START, true).kind).toBe("synced");
  });

  it("finds a simple move", () => {
    const r = syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR", true);
    expect(r.kind === "move" && r.move.san).toBe("e4");
  });

  it("ignores a lifted piece", () => {
    const r = syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR", true);
    expect(r).toEqual({ kind: "mismatch", squares: ["e2"] });
  });

  it("guides the opponent's move", () => {
    const c = new Chess();
    c.move("e4");
    c.move("e5");
    const r = syncStep(c, "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR", true);
    expect(r).toEqual({ kind: "mismatch", squares: ["e5", "e7"] });
  });

  it("handles castling only when both pieces moved", () => {
    const c = new Chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    expect(findMove(c, "r3k2r/8/8/8/8/8/8/R4K1R")?.san).toBe("Kf1");
    expect(findMove(c, "r3k2r/8/8/8/8/8/8/R5KR")).toBeNull();
    expect(findMove(c, "r3k2r/8/8/8/8/8/8/R4RK1")?.san).toBe("O-O");
  });

  it("handles en passant", () => {
    const c = new Chess("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    expect(findMove(c, "4k3/8/3P4/8/8/8/8/4K3")?.san).toBe("exd6");
  });

  it("handles promotion by piece and by pawn left on the square", () => {
    const c = new Chess("8/4P3/8/8/8/8/8/k3K3 w - - 0 1");
    expect(findMove(c, "4N3/8/8/8/8/8/8/k3K3")?.san).toBe("e8=N");
    expect(findMove(c, "4P3/8/8/8/8/8/8/k3K3")?.promotion).toBe("q");
  });

  it("detects takeback", () => {
    const c = new Chess();
    c.move("e4");
    const r = syncStep(c, START, true, START);
    expect(r.kind).toBe("takeback");
  });

  it("supports occupancy-only boards", () => {
    const occ = "????????/????????/8/8/4?3/8/????1???/????????";
    expect(findMove(new Chess(), occ)?.san).toBe("e4");
    expect(diffSquares(START, "????????/????????/8/8/8/8/????????/????????")).toEqual([]);
  });

  it("uses lifted squares to resolve captures on occupancy-only boards", () => {
    // The queen can take on d5 or a4: both leave the same squares occupied.
    const c = new Chess("4k3/8/8/3p4/p7/8/8/3QK3 w - - 0 1");
    const afterQxd5 = "4?3/8/8/3?4/?7/8/8/4?3";
    expect(findMove(c, afterQxd5)).toBeNull();
    expect(findMove(c, afterQxd5, new Set(["d1", "d5"]))?.san).toBe("Qxd5");
  });

  it("placementOf", () => {
    expect(placementOf(new Chess().fen())).toBe(START);
  });
});
