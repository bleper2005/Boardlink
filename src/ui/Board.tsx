import { expand, sqName } from "../sync";
import { settings } from "../core/store";

interface Props {
  placement: string;
  flipped?: boolean;
  lastMove?: [string, string] | null;
  /** Squares that differ from the game (drawn as a warning frame). */
  marks?: string[];
  /** Lit squares on the physical board. */
  leds?: string[];
  selected?: string | null;
  onSquare?: (sq: string) => void;
  coords?: boolean;
}

function pieceUrl(c: string): string {
  const color = c === c.toUpperCase() ? "w" : "b";
  return `/pieces/${settings.pieceSet}/${color}${c.toUpperCase()}.svg`;
}

export function Board({ placement, flipped, lastMove, marks, leds, selected, onSquare, coords = true }: Props) {
  const cells = expand(placement);
  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const rank = flipped ? row : 7 - row;
      const file = flipped ? 7 - col : col;
      const i = rank * 8 + file;
      const name = sqName(i);
      const p = cells[i];
      const cls = [
        "sq",
        (rank + file) % 2 === 0 ? "dark" : "light",
        lastMove?.includes(name) ? "last" : "",
        selected === name ? "sel" : "",
        marks?.includes(name) ? "mark" : "",
        leds?.includes(name) ? "led" : "",
      ].join(" ");
      squares.push(
        <div key={name} class={cls} onClick={onSquare ? () => onSquare(name) : undefined}>
          {coords && col === 0 && <span class="coord rank">{rank + 1}</span>}
          {coords && row === 7 && <span class="coord file">{name[0]}</span>}
          {p === "?" ? <span class="blob" /> : p ? <img src={pieceUrl(p)} alt={p} draggable={false} /> : null}
        </div>,
      );
    }
  }
  return <div class={`board ${onSquare ? "clickable" : ""}`}>{squares}</div>;
}
