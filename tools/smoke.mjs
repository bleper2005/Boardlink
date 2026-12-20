// Smoke test for the built Windows app: starts it with WebView2 remote debugging and
// drives the real window. Usage: node tools/smoke.mjs [path-to-exe]
import { spawn, execSync } from "node:child_process";

const exe = process.argv[2] ?? "src-tauri/target/release/boardlink.exe";
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const child = spawn(exe, [], {
  env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${PORT}` },
  stdio: "ignore",
});

async function target() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === "page" && t.url !== "about:blank");
      if (page) return page;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  throw new Error("app did not start");
}

let ws;
let seq = 0;
const waiting = new Map();
async function attach() {
  const page = await target();
  ws?.close();
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) {
      waiting.get(m.id)(m);
      waiting.delete(m.id);
    }
  };
  return page.url;
}
async function evaluate(expression) {
  const id = ++seq;
  const reply = new Promise((r) => waiting.set(id, r));
  ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
  const m = await reply;
  if (m.result?.exceptionDetails) return { error: m.result.exceptionDetails.exception?.description ?? m.result.exceptionDetails.text };
  return m.result?.result?.value;
}
const J = (code) => evaluate(`(async () => { ${code} })().then(v => JSON.stringify(v)).catch(e => JSON.stringify({ error: String(e) }))`).then((v) => (typeof v === "string" ? JSON.parse(v) : v));

let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? "  " + JSON.stringify(detail) : ""}`);
}

try {
  const home = await attach();
  await sleep(1500);
  check("app page loads", /tauri\.localhost|localhost/.test(home), home);
  check("interface renders", (await J(`await new Promise(r => setTimeout(r, 1500)); return document.querySelectorAll(".nav-item").length`)) === 6);

  const drivers = await J(`return (await window.__TAURI__.core.invoke("list_drivers")).map(d => d.id)`);
  check("drivers listed", Array.isArray(drivers) && drivers.includes("chessnut"), drivers);

  const scan = await J(`return await window.__TAURI__.core.invoke("scan_boards", { millis: 3000 })`);
  check("bluetooth scan runs", Array.isArray(scan), Array.isArray(scan) ? `${scan.length} devices` : scan);

  const ports = await J(`return await window.__TAURI__.core.invoke("serial_ports")`);
  check("serial ports listed", Array.isArray(ports), ports);

  await J(`await window.__TAURI__.core.invoke("connect_virtual")`);
  // Put e2-e4 on the virtual board now; the site bridge should relay it later.
  await J(`await window.__TAURI__.core.invoke("virtual_set", { placement: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR" })`);
  const st = await J(`return await window.__TAURI__.core.invoke("board_state")`);
  check("virtual board connects", st?.status === "connected" && st?.placement?.includes("4P3"), st?.placement);

  const engine = await J(`
    const w = new Worker("/engine/stockfish-19-lite-single.js");
    return await new Promise((res) => { w.onmessage = (e) => { if (String(e.data).startsWith("bestmove")) res(String(e.data)); };
      w.postMessage("uci"); w.postMessage("position startpos"); w.postMessage("go movetime 300"); setTimeout(() => res("timeout"), 15000); });`);
  check("stockfish answers in the app", String(engine).startsWith("bestmove"), engine);

  if (!process.argv.includes("--offline")) {
    await J(`window.__TAURI__.core.invoke("open_site", { site: "chesscom-computer" }); return 1`);
    await sleep(9000);
    const url = await attach();
    check("chess.com opens in the app window", url.includes("chess.com"), url);
    await sleep(3000);
    const pill = await J(`return [...document.querySelectorAll("body > div")].map(d => d.textContent).find(t => t.includes("Boardlink")) ?? null`);
    check("bridge overlay shown", !!pill, pill);
    const remote = await J(`return (await window.__TAURI_INTERNALS__.invoke("board_state")).status`);
    check("site can read the board", remote === "connected", remote);
    const denied = await J(`return await window.__TAURI_INTERNALS__.invoke("scan_boards", { millis: 100 })`);
    check("site cannot use other commands", !!denied?.error, denied);
    // The site can take a while to build its board, and the bridge waits 350 ms before relaying.
    let fen = null;
    for (let i = 0; i < 80; i++) {
      fen = await J(`return document.querySelector("wc-chess-board, chess-board")?.game?.getFEN?.() ?? null`);
      if (typeof fen === "string" && fen.includes("4P3")) break;
      await sleep(500);
    }
    check("site board found", typeof fen === "string", fen);
    check("bridge relayed e2-e4 from the board to the site", String(fen).includes("4P3"), fen);

    // A page outside the supported sites: no access to the board, but a way back.
    await J(`location.href = "https://example.com/"; return 1`);
    await sleep(5000);
    const away = await attach();
    check("left the chess site", away.includes("example.com"), away);
    const noAccess = await J(`try { return await window.__TAURI_INTERNALS__.invoke("board_state") } catch (e) { return { error: String(e) } }`);
    check("other sites cannot read the board", !!noAccess?.error, noAccess);
    const homeBtn = await J(`const b = document.getElementById("boardlink-home"); if (b) b.click(); return !!b`);
    check("other sites show a way back", homeBtn === true, homeBtn);
    await sleep(2500);
    const viaButton = await attach();
    check("the button returns to the app", /tauri\.localhost/.test(viaButton), viaButton);

    await J(`window.__TAURI__.core.invoke("open_site", { site: "chesscom-computer" }); return 1`);
    await sleep(7000);
    await attach();
    await J(`window.__TAURI_INTERNALS__.invoke("go_home"); return 1`);
    await sleep(2500);
    const back = await attach();
    check("back to the app", /tauri\.localhost/.test(back), back);
  }
} catch (e) {
  failed++;
  console.log("FAIL  exception", String(e));
} finally {
  ws?.close();
  try {
    execSync(`taskkill /PID ${child.pid}`, { stdio: "ignore" }); // polite close (WM_CLOSE)
  } catch {
    child.kill();
  }
}
console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
