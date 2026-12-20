// Talks to the Rust backend. In a plain browser (no Tauri) it falls back to an
// in-memory virtual board so the UI can be developed and tested without the app shell.

export interface Caps {
  pieceRecognition: boolean;
  leds: "none" | "perSquare" | "corners";
  movesPieces: boolean;
  battery: boolean;
  experimental: boolean;
}
export interface BoardState {
  status: "none" | "connecting" | "connected";
  kind: string;
  driver: string | null;
  name: string | null;
  caps: Caps | null;
  placement: string | null;
  battery: number | null;
  charging: boolean | null;
  info: string | null;
  leds: string[];
  moveDelayMs?: number;
}
export interface FoundBoard {
  address: string;
  name: string;
  driver: string | null;
  rssi: number | null;
}
export interface DriverInfo {
  id: string;
  name: string;
  transport: string;
  experimental: boolean;
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
const tauri = (window as any).__TAURI__;
export const inApp: boolean = !!tauri;

type Listener = (s: BoardState) => void;
const listeners = new Set<Listener>();

let mock: BoardState = {
  status: "none", kind: "", driver: null, name: null, caps: null,
  placement: null, battery: null, charging: null, info: null, leds: [],
};
function mockEmit() {
  const s = { ...mock, leds: [...mock.leds] };
  listeners.forEach((l) => l(s));
}

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  return tauri.core.invoke(cmd, args);
}

export function onBoardState(l: Listener): void {
  listeners.add(l);
}

export async function init(): Promise<BoardState> {
  if (!inApp) return mock;
  await tauri.event.listen("board-state", (e: { payload: BoardState }) =>
    listeners.forEach((l) => l(e.payload)),
  );
  return call<BoardState>("board_state");
}

export async function scanBoards(): Promise<FoundBoard[]> {
  if (!inApp) {
    await new Promise((r) => setTimeout(r, 600));
    return [];
  }
  return call("scan_boards", { millis: 4000 });
}

export async function connectBoard(b: FoundBoard, driver: string): Promise<void> {
  if (!inApp) return;
  return call("connect_board", { address: b.address, name: b.name, driver });
}

export async function serialPorts(): Promise<string[]> {
  if (!inApp) return [];
  return call("serial_ports");
}

export async function connectSerial(port: string, driver: string): Promise<void> {
  return call("connect_serial", { port, driver });
}

export async function connectVirtual(): Promise<void> {
  if (!inApp) {
    mock = {
      ...mock, status: "connected", kind: "virtual", driver: "virtual", name: "Virtual board",
      caps: { pieceRecognition: true, leds: "perSquare", movesPieces: false, battery: false, experimental: false },
      placement: START, leds: [],
    };
    return mockEmit();
  }
  return call("connect_virtual");
}

export async function virtualSet(placement: string): Promise<void> {
  if (!inApp) {
    mock.placement = placement;
    return mockEmit();
  }
  return call("virtual_set", { placement });
}

export async function disconnectBoard(): Promise<void> {
  if (!inApp) {
    mock = { ...mock, status: "none", kind: "", driver: null, name: null, caps: null, placement: null, leds: [] };
    return mockEmit();
  }
  return call("disconnect_board");
}

export async function setLeds(squares: string[]): Promise<void> {
  if (!inApp) {
    const next = [...squares].sort();
    if (next.join() === mock.leds.join()) return;
    mock.leds = next;
    return mockEmit();
  }
  return call("set_leds", { squares });
}

/** Board type, state and recent Bluetooth traffic as text, for bug reports. */
export async function diagnostics(): Promise<string> {
  if (!inApp) return `Boardlink (browser preview)\nboard: ${mock.name ?? "-"}\nplacement: ${mock.placement ?? "-"}`;
  return call("board_diagnostics");
}

export async function setMoveDelay(millis: number): Promise<void> {
  if (inApp) await call("set_move_delay", { millis });
}

export async function listDrivers(): Promise<DriverInfo[]> {
  if (!inApp)
    return [
      { id: "chessnut", name: "Chessnut Air / Air+ / Pro / Go", transport: "ble", experimental: false },
      { id: "millennium", name: "Millennium (ChessLink)", transport: "ble", experimental: true },
    ];
  return call("list_drivers");
}

export async function openSite(site: string): Promise<void> {
  if (!inApp) {
    alert("Sites open inside the installed app.");
    return;
  }
  return call("open_site", { site });
}
