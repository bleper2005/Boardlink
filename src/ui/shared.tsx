import type { ComponentChildren } from "preact";
import { connected, link } from "../core/link";
import { go } from "../core/store";

/** Board status, always visible. Opens the Board page. */
export function BoardChip() {
  const b = link.board;
  if (connected()) {
    return (
      <button class="chip on" onClick={() => go("board")} title="Board">
        <i />
        <span>{b.name ?? "Board"}</span>
        {b.battery != null && <span class="bat">{b.battery}%</span>}
      </button>
    );
  }
  return (
    <button class="chip off" onClick={() => go("board")}>
      {b.status === "connecting" ? "Connecting…" : "Connect board"}
    </button>
  );
}

export function Seg<T extends string | number>({ value, options, onChange }: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div class="seg" role="radiogroup">
      {options.map(([v, label]) => (
        <button key={String(v)} role="radio" aria-checked={v === value} class={v === value ? "on" : ""} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="field">
      <span class="field-label">{label}</span>
      {children}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="toggle">
      <span>
        <span class="toggle-label">{label}</span>
        {hint && <span class="quiet block">{hint}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange((e.target as HTMLInputElement).checked)} />
    </label>
  );
}

export function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <header class="page-head">
      <h1>{title}</h1>
      {sub && <p class="quiet">{sub}</p>}
    </header>
  );
}
