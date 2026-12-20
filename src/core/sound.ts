import type { Move } from "chess.js";
import { settings } from "./store";

let audio: AudioContext | null = null;

export function beep(freq = 520, ms = 90): void {
  if (!settings.sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.15, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch {
    /* no audio device */
  }
}

const NAMES: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" };

export function speak(san: string): void {
  if (!settings.speak || !("speechSynthesis" in window)) return;
  let t = san.replace(/[+#]/g, "");
  if (t === "O-O") t = "castles short";
  else if (t === "O-O-O") t = "castles long";
  else {
    t = t.replace(/=([QRBN])/, (_, p) => ` promotes to ${NAMES[p]}`).replace("x", " takes ");
    t = t.replace(/^[KQRBN]/, (p) => NAMES[p] + " ");
    t = t.replace(/([a-h])([1-8])/g, "$1 $2");
  }
  if (san.includes("#")) t += ", checkmate";
  else if (san.includes("+")) t += ", check";
  speechSynthesis.speak(new SpeechSynthesisUtterance(t));
}

/** A move the user has to replay on the board: make it noticeable. */
export function announce(m: Move | undefined): void {
  if (!m) return;
  beep(660, 120);
  speak(m.san);
}
