// Drives the built interface in a headless browser with the virtual board and checks the
// things that are easy to break: move detection, wrong moves, resuming, rematch.
//
//   npm run build && npx vite preview --port 5290 --strictPort
//   node tools/uitest.mjs http://localhost:5290/
//
// Needs `puppeteer-core` (npm i --no-save puppeteer-core) and a Chromium-based browser;
// set BROWSER to its path if it is not found.
import puppeteer from "puppeteer-core";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:5290/";
const candidates = [
  process.env.BROWSER,
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error("No browser found. Set BROWSER to a Chromium-based browser.");

const browser = await puppeteer.launch({ executablePath, userDataDir: mkdtempSync(join(tmpdir(), "boardlink-ui-")), headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && !m.text().includes("Failed to load resource") && errors.push(m.text()));
page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
  if (!ok) failed++;
};
const click = (text) => page.evaluate((t) => {
  const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === t);
  if (!b) throw new Error("no button " + t);
  b.click();
}, text);
const has = (text) => page.evaluate((t) => [...document.querySelectorAll("button")].some((x) => x.textContent.trim() === t), text);
const vmove = (from, to) => page.evaluate(async (from, to) => {
  const board = document.querySelector(".virtual .board");
  const flipped = window.boardlink.game.session?.flipped;
  const sq = (n) => {
    const f = "abcdefgh".indexOf(n[0]), r = Number(n[1]) - 1;
    return board.children[flipped ? r * 8 + (7 - f) : (7 - r) * 8 + f];
  };
  sq(from).click();
  await new Promise((r) => setTimeout(r, 100));
  sq(to).click();
}, from, to);
const state = () => page.evaluate(() => {
  const s = window.boardlink.game.session;
  return s && { moves: s.chess.history(), over: s.over, note: s.note, turn: s.chess.turn(), color: s.userColor, title: window.boardlink.link.instruction.title, tone: window.boardlink.link.instruction.tone, leds: window.boardlink.link.board.leds };
});
const until = async (fn, ms = 12000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await wait(150);
  }
  return null;
};
const virtualBoard = async () => { await click("Board"); await wait(200); if (await has("Use virtual board")) await click("Use virtual board"); await wait(300); await click("Play"); await wait(200); };

await page.goto(url, { waitUntil: "networkidle0" });
await page.evaluate(() => localStorage.clear());
await page.evaluateOnNewDocument(() => {
  // Count sounds instead of playing them.
  window.beeps = 0;
  const C = window.AudioContext;
  if (C) {
    const make = C.prototype.createOscillator;
    C.prototype.createOscillator = function () { window.beeps++; return make.call(this); };
  }
});
await page.reload({ waitUntil: "networkidle0" });

// ---- a game against the engine on the virtual board ----
await virtualBoard();
await click("Start game");
await wait(500);
let st = await state();
check("game starts with the user to move", st?.tone === "go" && st.moves.length === 0, JSON.stringify(st?.title));

// lifting a piece is a move in progress, not an error
await page.evaluate(() => {
  const board = document.querySelector(".virtual .board");
  board.children[6 * 8 + 4].click(); // e2
});
await wait(150); await click("Remove e2"); await wait(700);
st = await state();
check("a lifted piece is not flagged", st.tone === "go" && st.leds.length === 0 && st.moves.length === 0, `${st.tone} ${st.leds}`);
await click("Match game"); await wait(300);

await vmove("e2", "e4");
st = await until(async () => { const s = await state(); return s.moves.length >= 2 ? s : null; });
check("move detected and the engine answers", !!st && st.moves[0] === "e4", JSON.stringify(st?.moves));
st = await state();
check("lights show the engine's move", st.tone === "fix" && st.leds.length >= 2 && st.title.startsWith("Play "), `${st.title} ${st.leds}`);

// while carrying out the engine's move, lifting its piece must keep the guidance on
const reply = await page.evaluate(() => { const h = window.boardlink.game.session.chess.history({ verbose: true }); const m = h[h.length - 1]; return [m.from, m.to]; });
await page.evaluate((from) => {
  const board = document.querySelector(".virtual .board");
  const f = "abcdefgh".indexOf(from[0]), r = Number(from[1]) - 1;
  board.children[(7 - r) * 8 + f].click();
}, reply[0]);
await wait(150); await click(`Remove ${reply[0]}`); await wait(600);
st = await state();
check("guidance stays on while the engine's piece is in the hand", st.tone === "fix" && st.leds.includes(reply[1]), `${st.tone} ${st.leds}`);
await click("Match game"); await wait(400);
st = await state();
check("board in step again", st.tone === "go" && st.leds.length === 0, st.title);

// ---- the game survives the app being closed ----
await page.reload({ waitUntil: "networkidle0" });
check("unfinished game is offered after a restart", await has("Continue"));
await click("Continue"); await wait(500);
st = await state();
check("resumed with its moves", st?.moves.length === 2 && st.moves[0] === "e4", JSON.stringify(st?.moves));
await page.evaluate(() => document.querySelector(".icon-btn").click()); await wait(200);
await page.evaluate(() => [...document.querySelectorAll(".notice button")].find((b) => b.textContent.trim() === "Leave")?.click());
await wait(300);
check("a game left on purpose is not offered again", !(await has("Continue")));

// ---- rematch ----
await virtualBoard();
await click("Start game"); await wait(400);
await vmove("d2", "d4");
await until(async () => (await state()).moves.length >= 2);
await click("Resign"); await wait(200); await click("Resign"); await wait(300);
st = await state();
check("resigning ends the game", !!st.over, st.over);
await click("Start position"); await wait(300); // set the pieces up again, as on a real board
await click("New game"); await wait(500);
st = await state();
check("New game starts a fresh game", st && !st.over && st.moves.length === 0);
await page.evaluate(() => document.querySelector(".icon-btn").click()); await wait(300);

// ---- a wrong puzzle move is refused once, not over and over ----
await click("Puzzles"); await wait(200);
await click("Solve a puzzle");
await until(async () => (await state())?.note?.startsWith("Find"));
await click("Match game"); await wait(500);
let wrong = null;
const legal = await page.evaluate(() => window.boardlink.game.session.chess.moves({ verbose: true }).filter((m) => !m.captured && !m.promotion && !m.san.includes("O-O")).map((m) => [m.from, m.to]));
for (const [from, to] of legal) {
  await page.evaluate(() => (window.beeps = 0));
  await vmove(from, to);
  const s = await until(async () => { const x = await state(); return x.note.includes("is not the move") || x.moves.length > 1 || x.over ? x : null; }, 3000);
  if (s && s.note.includes("is not the move")) { wrong = [from, to]; break; }
  break; // first try happened to be right (or nothing happened): no wrong move to test with
}
if (wrong) {
  await wait(3000);
  const beeps = await page.evaluate(() => window.beeps);
  st = await state();
  check("a wrong puzzle move is refused once", beeps <= 1, `${beeps} sounds in 3 s`);
  check("the board shows what to put back", st.tone === "fix" && st.leds.length === 2, `${st.tone} ${st.leds}`);
  await click("Match game"); await wait(400);
  st = await state();
  check("puzzle continues after putting the piece back", st.tone === "go" && !st.over, st.title);
} else console.log("SKIP  wrong puzzle move (the first legal move tried was the solution)");
await click("Hint"); await wait(200);
check("hint names a square", (await state()).note.startsWith("Hint"));

await page.evaluate(() => document.querySelector(".icon-btn").click()); await wait(300);

// ---- the back button ----
const onPage = () => page.evaluate(() => document.querySelector(".nav-item.on")?.textContent.trim() ?? "(game)");
await click("Play"); await wait(200);
await click("Settings"); await wait(200);
await page.goBack(); await wait(300);
check("back returns to the Play page", (await onPage()) === "Play", await onPage());
await virtualBoard();
await click("Start game"); await wait(400);
await click("Start position"); await wait(300);
await vmove("e2", "e4");
await until(async () => (await state()).moves.length >= 2);
await page.goBack(); await wait(300);
check("back asks before leaving a running game", await page.evaluate(() => !!window.boardlink.game.session && document.body.textContent.includes("Leave this game?")));
await page.evaluate(() => [...document.querySelectorAll(".notice button")].find((b) => b.textContent.trim() === "Leave")?.click());
await wait(400);
check("leaving ends the session", (await state()) === null && (await onPage()) === "Play");

// ---- replay with evaluation ----
await click("Games"); await wait(300);
await page.evaluate(() => document.querySelector(".list-row").click()); await wait(300);
await click("End"); await wait(100);
await page.evaluate(() => document.querySelector(".toggle input").click());
const evalText = await until(() => page.evaluate(() => { const t = document.querySelector(".eval-line")?.textContent ?? ""; return /[+-]?\d+\.\d|#/.test(t) ? t : null; }), 15000);
check("a saved game can be reviewed with the engine", !!evalText, String(evalText).slice(0, 60));
await click("Back to list"); await wait(200);

// ---- choosing the promotion piece when playing on screen ----
await click("Board"); await wait(200); await click("Disconnect"); await wait(300);
await page.evaluate(() => window.boardlink.startComputerGame("7k/4P3/8/8/8/8/8/K7 w - - 0 1")); await wait(400);
const tap = (n) => page.evaluate((n) => {
  const board = document.querySelector(".stage .board");
  board.children[(8 - Number(n[1])) * 8 + "abcdefgh".indexOf(n[0])].click();
}, n);
await tap("e7"); await wait(150); await tap("e8"); await wait(250);
check("a pawn reaching the last rank asks for a piece", await has("Knight"));
await click("Knight");
st = await until(async () => { const x = await state(); return x.moves.length >= 1 ? x : null; });
check("the chosen piece is used", st?.moves[0]?.startsWith("e8=N"), JSON.stringify(st?.moves));

check("no errors in the page", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
