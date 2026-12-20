// UCI wrapper around the bundled engines. Each engine runs in its own web worker.

export interface Level {
  name: string;
  /** Stockfish only */
  skill?: number;
  elo?: number;
  /** Fixed search depth, for engines without a strength option */
  depth?: number;
  movetime: number;
}

export interface EngineInfo {
  id: string;
  name: string;
  about: string;
  url: string;
  levels: Level[];
}

const depthLevels = (depths: number[]): Level[] => {
  const names = ["Beginner", "Casual", "Club", "Strong", "Expert"];
  return [
    ...depths.map((d, i) => ({ name: names[i], depth: d, movetime: 4000 })),
    { name: "Maximum", movetime: 2500 },
  ];
};

export const ENGINES: EngineInfo[] = [
  {
    id: "stockfish",
    name: "Stockfish",
    about: "The strongest engine. Adjustable from beginner to far beyond any human.",
    url: "/engine/stockfish-19-lite-single.js",
    levels: [
      { name: "Beginner", skill: 0, movetime: 200, elo: 1320 },
      { name: "Casual", skill: 3, movetime: 300, elo: 1500 },
      { name: "Club", skill: 8, movetime: 500, elo: 1800 },
      { name: "Strong", skill: 13, movetime: 800, elo: 2200 },
      { name: "Expert", skill: 17, movetime: 1200, elo: 2600 },
      { name: "Maximum", skill: 20, movetime: 2000 },
    ],
  },
  {
    id: "lozza",
    name: "Lozza",
    about: "A JavaScript engine by Colin Jenkins with a direct, tactical style.",
    url: "/engine/lozza.js",
    levels: depthLevels([1, 2, 4, 6, 9]),
  },
  {
    id: "tomitank",
    name: "tomitankChess",
    about: "A Hungarian JavaScript engine by Tamás Kuzmics. Solid positional play.",
    url: "/engine/tomitankChess.js",
    levels: depthLevels([1, 2, 4, 6, 9]),
  },
];

export class Engine {
  private worker: Worker;
  private ready: Promise<unknown>;
  private waiting: ((line: string) => void)[] = [];

  constructor(private info: EngineInfo) {
    this.worker = new Worker(info.url);
    this.worker.onmessage = (e) => {
      for (const line of String(e.data).split("\n")) this.waiting.slice().forEach((w) => w(line.trim()));
    };
    this.ready = this.until("uciok", "uci").then(() => {
      this.worker.postMessage("ucinewgame");
      return this.until("readyok", "isready");
    });
  }

  private until(prefix: string, send: string): Promise<string> {
    return new Promise<string>((resolve) => {
      const fn = (line: string) => {
        if (line.startsWith(prefix)) {
          this.waiting = this.waiting.filter((w) => w !== fn);
          resolve(line);
        }
      };
      this.waiting.push(fn);
      this.worker.postMessage(send);
    });
  }

  async bestMove(fen: string, level: Level): Promise<string | null> {
    await this.ready;
    if (this.info.id === "stockfish") {
      this.worker.postMessage(`setoption name Skill Level value ${level.skill ?? 20}`);
      this.worker.postMessage(`setoption name UCI_LimitStrength value ${level.elo ? "true" : "false"}`);
      if (level.elo) this.worker.postMessage(`setoption name UCI_Elo value ${level.elo}`);
    }
    this.worker.postMessage(`position fen ${fen}`);
    const go = level.depth ? `go depth ${level.depth}` : `go movetime ${level.movetime}`;
    const line = await this.until("bestmove", go);
    const mv = line.split(/\s+/)[1];
    return mv && mv !== "(none)" && mv !== "0000" ? mv : null;
  }

  dispose(): void {
    this.worker.terminate();
  }
}
