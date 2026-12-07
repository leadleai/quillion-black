import "server-only";

/**
 * A tiny figure language for the pattern and spatial puzzles, rendered to
 * SVG strings on the server. Every figure is original and drawn from data.
 */
const BONE = "#e8e4dc";
const RED = "#8b0000";
const ASH = "#8f8a82";

export type Fill = "none" | "solid" | "red";
export type Edge = "T" | "B" | "L" | "R" | "D1" | "D2";
export type Shape =
  | { k: "circle" | "square" | "triangle" | "diamond" | "hex"; x: number; y: number; s: number; f: Fill }
  | { k: "arrow" | "line"; x: number; y: number; s: number; r: number }
  | { k: "dot"; x: number; y: number }
  | { k: "seg"; e: Edge }
  | { k: "hand"; r: number }
  | { k: "orbit"; r: number }
  | { k: "frame" };
export type Cell = Shape[];

const fillOf = (f: Fill) => (f === "solid" ? BONE : f === "red" ? RED : "none");
const pts = (p: Array<[number, number]>) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function shapeSvg(sh: Shape): string {
  const stroke = `stroke="${BONE}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
  switch (sh.k) {
    case "circle":
      return `<circle cx="${sh.x}" cy="${sh.y}" r="${sh.s / 2}" fill="${fillOf(sh.f)}" ${stroke}/>`;
    case "square":
      return `<rect x="${sh.x - sh.s / 2}" y="${sh.y - sh.s / 2}" width="${sh.s}" height="${sh.s}" fill="${fillOf(sh.f)}" ${stroke}/>`;
    case "triangle": {
      const h = sh.s / 2;
      return `<polygon points="${pts([[sh.x, sh.y - h], [sh.x + h, sh.y + h * 0.85], [sh.x - h, sh.y + h * 0.85]])}" fill="${fillOf(sh.f)}" ${stroke}/>`;
    }
    case "diamond": {
      const h = sh.s / 2;
      return `<polygon points="${pts([[sh.x, sh.y - h], [sh.x + h, sh.y], [sh.x, sh.y + h], [sh.x - h, sh.y]])}" fill="${fillOf(sh.f)}" ${stroke}/>`;
    }
    case "hex": {
      const h = sh.s / 2;
      const p: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) p.push([sh.x + h * Math.cos((Math.PI / 3) * i), sh.y + h * Math.sin((Math.PI / 3) * i)]);
      return `<polygon points="${pts(p)}" fill="${fillOf(sh.f)}" ${stroke}/>`;
    }
    case "line":
      return `<line x1="${sh.x - sh.s / 2}" y1="${sh.y}" x2="${sh.x + sh.s / 2}" y2="${sh.y}" ${stroke} transform="rotate(${sh.r} ${sh.x} ${sh.y})"/>`;
    case "arrow": {
      const h = sh.s / 2;
      return `<g transform="rotate(${sh.r} ${sh.x} ${sh.y})" fill="none" ${stroke}><line x1="${sh.x}" y1="${sh.y + h}" x2="${sh.x}" y2="${sh.y - h}"/><polyline points="${pts([[sh.x - h * 0.45, sh.y - h * 0.5], [sh.x, sh.y - h], [sh.x + h * 0.45, sh.y - h * 0.5]])}"/></g>`;
    }
    case "dot":
      return `<circle cx="${sh.x}" cy="${sh.y}" r="5" fill="${BONE}"/>`;
    case "seg": {
      const m: Record<Edge, [number, number, number, number]> = {
        T: [22, 22, 78, 22], B: [22, 78, 78, 78], L: [22, 22, 22, 78], R: [78, 22, 78, 78], D1: [22, 22, 78, 78], D2: [78, 22, 22, 78],
      };
      const [x1, y1, x2, y2] = m[sh.e];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${stroke} stroke-width="3"/>`;
    }
    case "hand": {
      const a = (sh.r * Math.PI) / 180;
      return `<line x1="50" y1="50" x2="${(50 + 26 * Math.sin(a)).toFixed(1)}" y2="${(50 - 26 * Math.cos(a)).toFixed(1)}" ${stroke} stroke-width="3"/><circle cx="50" cy="50" r="3" fill="${BONE}"/>`;
    }
    case "orbit": {
      const a = (sh.r * Math.PI) / 180;
      return `<circle cx="50" cy="50" r="36" fill="none" stroke="${ASH}" stroke-width="1" stroke-dasharray="2 4"/><circle cx="${(50 + 36 * Math.sin(a)).toFixed(1)}" cy="${(50 - 36 * Math.cos(a)).toFixed(1)}" r="5.5" fill="${RED}" stroke="${BONE}" stroke-width="1.5"/>`;
    }
    case "frame":
      return `<rect x="18" y="18" width="64" height="64" fill="none" stroke="${ASH}" stroke-width="1.5"/>`;
  }
}

const cellSvg = (c: Cell) => c.map(shapeSvg).join("");

/** n copies of a shape, laid out evenly inside a 100×100 cell. */
export function many(n: number, k: "circle" | "square" | "triangle" | "diamond" | "hex", f: Fill = "none"): Cell {
  const layouts: Record<number, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [[30, 50], [70, 50]],
    3: [[22, 50], [50, 50], [78, 50]],
    4: [[30, 30], [70, 30], [30, 70], [70, 70]],
    5: [[25, 28], [75, 28], [50, 50], [25, 72], [75, 72]],
    6: [[22, 32], [50, 32], [78, 32], [22, 68], [50, 68], [78, 68]],
  };
  const s = n === 1 ? 40 : n === 2 ? 30 : 20;
  return layouts[n].map(([x, y]) => ({ k, x, y, s, f }));
}

export function arrows(n: number, r: number): Cell {
  const xs = n === 1 ? [50] : n === 2 ? [34, 66] : [24, 50, 76];
  return xs.map((x) => ({ k: "arrow" as const, x, y: 50, s: n === 1 ? 44 : 30, r }));
}

export const one = (k: "circle" | "square" | "triangle" | "diamond" | "hex", f: Fill = "none", s = 40): Cell => [{ k, x: 50, y: 50, s, f }];

/** A 3×3 (or 2×2) matrix with one missing cell drawn as "?". */
export function matrixSvg(grid: Array<Array<Cell | null>>): string {
  const n = grid.length;
  const size = 100;
  const gap = 8;
  const total = n * size + (n - 1) * gap;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" role="img" aria-label="A ${n} by ${n} pattern with one missing piece">`;
  grid.forEach((row, r) =>
    row.forEach((cell, c) => {
      const x = c * (size + gap);
      const y = r * (size + gap);
      out += `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="98" height="98" fill="none" stroke="${ASH}" stroke-opacity="0.45" stroke-width="1"/>`;
      out += cell
        ? cellSvg(cell)
        : `<text x="50" y="62" text-anchor="middle" font-family="serif" font-style="italic" font-size="38" fill="${RED}">?</text>`;
      out += `</g>`;
    }),
  );
  return out + `</svg>`;
}

export function optionSvg(cell: Cell): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="option">${cellSvg(cell)}</svg>`;
}

// ── Polyominoes (rotation / mirror / cube nets) ───────────────────────

export type Poly = { cells: Array<[number, number]>; dot?: number; red?: number };

const normalise = (p: Poly): Poly => {
  const minX = Math.min(...p.cells.map((c) => c[0]));
  const minY = Math.min(...p.cells.map((c) => c[1]));
  return { ...p, cells: p.cells.map(([x, y]) => [x - minX, y - minY]) };
};
/** Rotate 90° clockwise, `times` times. */
export const rot = (p: Poly, times = 1): Poly => {
  let q = p;
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) q = normalise({ ...q, cells: q.cells.map(([x, y]) => [-y, x]) });
  return normalise(q);
};
/** Mirror left↔right. */
export const flip = (p: Poly): Poly => normalise({ ...p, cells: p.cells.map(([x, y]) => [-x, y]) });

export function polySvg(p: Poly, label = "shape"): string {
  const q = normalise(p);
  const w = Math.max(...q.cells.map((c) => c[0])) + 1;
  const h = Math.max(...q.cells.map((c) => c[1])) + 1;
  const unit = Math.min(80 / w, 80 / h);
  const ox = (100 - unit * w) / 2;
  const oy = (100 - unit * h) / 2;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${label}">`;
  q.cells.forEach(([x, y], i) => {
    const fill = i === q.red ? RED : "none";
    out += `<rect x="${(ox + x * unit).toFixed(1)}" y="${(oy + y * unit).toFixed(1)}" width="${unit.toFixed(1)}" height="${unit.toFixed(1)}" fill="${fill}" stroke="${BONE}" stroke-width="2"/>`;
    if (i === q.dot)
      out += `<circle cx="${(ox + (x + 0.5) * unit).toFixed(1)}" cy="${(oy + (y + 0.5) * unit).toFixed(1)}" r="${(unit * 0.16).toFixed(1)}" fill="${BONE}"/>`;
  });
  return out + `</svg>`;
}

// ── Paper folding ─────────────────────────────────────────────────────

export function sheetSvg(holes: Array<[number, number]>): string {
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="unfolded sheet"><rect x="10" y="10" width="80" height="80" fill="none" stroke="${BONE}" stroke-width="2"/>`;
  for (const [x, y] of holes) out += `<circle cx="${10 + x * 0.8}" cy="${10 + y * 0.8}" r="5" fill="${RED}" stroke="${BONE}" stroke-width="1.2"/>`;
  return out + `</svg>`;
}

/** Fold steps drawn left to right: full sheet → folded → punched. */
export function foldSvg(steps: "half" | "quarter", hole: [number, number]): string {
  const dash = `stroke="${BONE}" stroke-width="1.5" stroke-dasharray="4 4"`;
  const sheet = `fill="none" stroke="${BONE}" stroke-width="2"`;
  const arrow = (x: number) =>
    `<path d="M${x} 50 h18 m-6 -5 l6 5 l-6 5" fill="none" stroke="${ASH}" stroke-width="1.5"/>`;
  const hx = (x0: number, w: number, fx: number) => x0 + (fx / 100) * w;
  if (steps === "half") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 100" role="img" aria-label="A square folded in half from left to right, then punched once">
<rect x="10" y="20" width="60" height="60" ${sheet}/><line x1="40" y1="16" x2="40" y2="84" ${dash}/>
<path d="M22 12 q18 -10 30 0" fill="none" stroke="${ASH}" stroke-width="1.5"/>${arrow(80)}
<rect x="120" y="20" width="30" height="60" ${sheet}/>${arrow(160)}
<rect x="200" y="20" width="30" height="60" ${sheet}/>
<circle cx="${hx(170, 60, hole[0])}" cy="${20 + (hole[1] / 100) * 60}" r="4.5" fill="${RED}" stroke="${BONE}" stroke-width="1.2"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100" role="img" aria-label="A square folded left onto right, then top onto bottom, then punched once">
<rect x="6" y="20" width="60" height="60" ${sheet}/><line x1="36" y1="16" x2="36" y2="84" ${dash}/>${arrow(72)}
<rect x="112" y="20" width="30" height="60" ${sheet}/><line x1="108" y1="50" x2="146" y2="50" ${dash}/>${arrow(152)}
<rect x="196" y="50" width="30" height="30" ${sheet}/>${arrow(232)}
<rect x="262" y="50" width="30" height="30" ${sheet}/>
<circle cx="${232 + (hole[0] / 100) * 60}" cy="${20 + (hole[1] / 100) * 60}" r="4.5" fill="${RED}" stroke="${BONE}" stroke-width="1.2"/></svg>`;
}
