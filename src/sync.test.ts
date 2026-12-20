import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { couldBeCastling, diffSquares, findMove, placementOf, syncStep } from "./sync";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

describe("sync", () => {
  it("is synced at the start", () => {
    expect(syncStep(new Chess(), START, true).kind).toBe("synced");
  });

  it("finds a simple move", () => {
    const r = syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR", true);
    expect(r.kind === "move" && r.move.san).toBe("e4");
  });

  it("does not play a move while a piece is only lifted", () => {
    const r = syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR", true);
    expect(r).toEqual({ kind: "moving" });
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

  describe("move in progress", () => {
    it("treats a lifted piece as a move in progress", () => {
      expect(syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR", true).kind).toBe("moving");
      // not when it is the other side's turn to move on this board
      expect(syncStep(new Chess(), "rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR", false).kind).toBe("mismatch");
    });

    it("covers every stage of a capture", () => {
      const c = new Chess("rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2");
      // own pawn lifted, then the captured pawn lifted too
      expect(syncStep(c, "rnbqkbnr/ppp1pppp/8/3p4/8/8/PPPP1PPP/RNBQKBNR", true).kind).toBe("moving");
      expect(syncStep(c, "rnbqkbnr/ppp1pppp/8/8/8/8/PPPP1PPP/RNBQKBNR", true).kind).toBe("moving");
      const done = syncStep(c, "rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR", true);
      expect(done.kind === "move" && done.move.san).toBe("exd5");
    });

    it("covers castling with the king lifted first", () => {
      const c = new Chess("r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3");
      expect(syncStep(c, "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQ3R", true).kind).toBe("moving");
      expect(syncStep(c, "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQ2K1", true).kind).toBe("moving");
    });

    it("does not excuse a piece missing elsewhere", () => {
      // a8 rook gone: no white move explains that
      expect(syncStep(new Chess(), "1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR", true).kind).toBe("mismatch");
    });

    it("without piece recognition, lifting a piece is not a capture", () => {
      const c = new Chess("rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2");
      const lifted = "????????/???1????/8/3?4/8/8/????1???/????????"; // e4 pawn in the hand
      expect(syncStep(c, lifted, true, undefined, new Set(["e4"])).kind).toBe("moving");
      const r = syncStep(c, lifted, true, undefined, new Set(["e4", "d5"]));
      expect(r.kind === "move" && r.move.san).toBe("exd5");
    });
  });

  it("knows a rook move that may be half a castle", () => {
    const c = new Chess("r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1");
    const mv = (san: string) => c.moves({ verbose: true }).find((m) => m.san === san)!;
    expect(couldBeCastling(c, mv("Rf1"))).toBe(true);
    expect(couldBeCastling(c, mv("Rd1"))).toBe(true);
    expect(couldBeCastling(c, mv("Rg1"))).toBe(false);
    expect(couldBeCastling(c, mv("Kf1"))).toBe(false);
    // no castling rights: an ordinary rook move
    const d = new Chess("r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w - - 0 1");
    expect(couldBeCastling(d, d.moves({ verbose: true }).find((m) => m.san === "Rf1")!)).toBe(false);
  });
});
