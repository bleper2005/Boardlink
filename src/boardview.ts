// Draws a chess position into an element. No dependencies.
import { expand, sqName } from "./sync";

export interface BoardViewOptions {
  flipped?: boolean;
  lastMove?: [string, string] | null;
  leds?: string[];
  marks?: string[];
  selected?: string | null;
  onSquare?: (sq: string, ev: MouseEvent) => void;
  pieceSet?: string;
}

function pieceUrl(set: string, c: string): string {
  const color = c === c.toUpperCase() ? "w" : "b";
  return `/pieces/${set}/${color}${c.toUpperCase()}.svg`;
}

export function renderBoard(el: HTMLElement, placement: string, o: BoardViewOptions = {}): void {
  const sq = expand(placement);
  el.classList.add("board");
  el.replaceChildren();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const rank = o.flipped ? row : 7 - row;
      const file = o.flipped ? 7 - col : col;
      const i = rank * 8 + file;
      const name = sqName(i);
      const d = document.createElement("div");
      d.className = "sq " + ((rank + file) % 2 === 0 ? "dark" : "light");
      d.dataset.sq = name;
      if (o.lastMove?.includes(name)) d.classList.add("last");
      if (o.marks?.includes(name)) d.classList.add("mark");
      if (o.leds?.includes(name)) d.classList.add("led");
      if (o.selected === name) d.classList.add("sel");
      if (col === 0) d.insertAdjacentHTML("beforeend", `<span class="coord r">${rank + 1}</span>`);
      if (row === 7) d.insertAdjacentHTML("beforeend", `<span class="coord f">${name[0]}</span>`);
      const p = sq[i];
      if (p === "?") d.insertAdjacentHTML("beforeend", `<span class="blob"></span>`);
      else if (p) {
        const img = document.createElement("img");
        img.src = pieceUrl(o.pieceSet ?? "cburnett", p);
        img.alt = p;
        img.draggable = false;
        d.appendChild(img);
      }
      if (o.onSquare) d.addEventListener("click", (ev) => o.onSquare!(name, ev));
      el.appendChild(d);
    }
  }
}

/** Build a FEN placement from 64 entries. */
export function collapse(sq: string[]): string {
  const ranks: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let s = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = sq[r * 8 + f];
      if (!p) empty++;
      else {
        if (empty) s += empty;
        empty = 0;
        s += p;
      }
    }
    if (empty) s += empty;
    ranks.push(s);
  }
  return ranks.join("/");
}
