import "server-only";
import {
  arrows,
  flip,
  foldSvg,
  many,
  matrixSvg,
  one,
  optionSvg,
  polySvg,
  rot,
  sheetSvg,
  type Cell,
  type Edge,
  type Poly,
} from "./figures";

/**
 * The question pool: 60 original items, 12 in each of five categories,
 * four at each difficulty (1 easy · 2 medium · 3 hard).
 *
 * SERVER ONLY. `answer` is the index of the correct option and never
 * leaves the server; the browser receives a shuffled copy without it.
 */
export type Category = "pattern" | "sequence" | "logic" | "verbal" | "spatial";
export type Option = { text?: string; svg?: string };
export type Question = {
  id: string;
  cat: Category;
  d: 1 | 2 | 3;
  prompt: string;
  figure?: string;
  options: Option[];
  answer: number;
};

const T = (...xs: Array<string | number>): Option[] => xs.map((x) => ({ text: String(x) }));
const O = (...cells: Cell[]): Option[] => cells.map((c) => ({ svg: optionSvg(c) }));
const P = (...polys: Poly[]): Option[] => polys.map((p) => ({ svg: polySvg(p, "option") }));

const MATRIX = "Which piece completes the pattern?";
const segs = (...e: Edge[]): Cell => e.map((x) => ({ k: "seg" as const, e: x }));
const corner = (pos: "TL" | "TR" | "BR" | "BL"): Cell => [
  { k: "frame" },
  { k: "dot", x: pos.endsWith("L") ? 28 : 72, y: pos.startsWith("T") ? 28 : 72 },
];
const clock = (hand: number, orbit: number): Cell => [{ k: "orbit", r: orbit }, { k: "hand", r: hand }];

// ── Pattern / matrix ──────────────────────────────────────────────────
const pattern: Question[] = [
  {
    id: "pt01", cat: "pattern", d: 1, prompt: MATRIX,
    figure: matrixSvg([
      [many(1, "circle"), many(2, "circle"), many(3, "circle")],
      [many(1, "square"), many(2, "square"), many(3, "square")],
      [many(1, "triangle"), many(2, "triangle"), null],
    ]),
    options: O(many(3, "triangle"), many(2, "triangle"), many(3, "square"), many(4, "triangle")),
    answer: 0,
  },
  {
    id: "pt02", cat: "pattern", d: 1, prompt: MATRIX,
    figure: matrixSvg([
      [one("circle"), one("circle", "solid"), one("circle", "red")],
      [one("square"), one("square", "solid"), one("square", "red")],
      [one("diamond"), one("diamond", "solid"), null],
    ]),
    options: O(one("diamond", "solid"), one("square", "red"), one("diamond", "red"), one("diamond")),
    answer: 2,
  },
  {
    id: "pt03", cat: "pattern", d: 1, prompt: MATRIX,
    figure: matrixSvg([
      [arrows(1, 0), arrows(1, 45), arrows(1, 90)],
      [arrows(1, 90), arrows(1, 135), arrows(1, 180)],
      [arrows(1, 180), arrows(1, 225), null],
    ]),
    options: O(arrows(1, 225), arrows(1, 90), arrows(1, 315), arrows(1, 270)),
    answer: 3,
  },
  {
    id: "pt04", cat: "pattern", d: 1, prompt: MATRIX,
    figure: matrixSvg([
      [one("circle", "none", 18), one("circle", "none", 32), one("circle", "none", 46)],
      [one("hex", "none", 18), one("hex", "none", 32), one("hex", "none", 46)],
      [one("square", "none", 18), one("square", "none", 32), null],
    ]),
    options: O(one("square", "none", 32), one("square", "none", 46), one("hex", "none", 46), one("square", "none", 18)),
    answer: 1,
  },
  {
    id: "pt05", cat: "pattern", d: 2, prompt: MATRIX,
    figure: matrixSvg([
      [one("circle"), one("triangle", "solid"), one("square", "red")],
      [one("triangle", "red"), one("square"), one("circle", "solid")],
      [one("square", "solid"), one("circle", "red"), null],
    ]),
    options: O(one("triangle", "solid"), one("triangle", "red"), one("square"), one("triangle")),
    answer: 3,
  },
  {
    id: "pt06", cat: "pattern", d: 2, prompt: MATRIX,
    figure: matrixSvg([
      [[{ k: "line", x: 50, y: 50, s: 56, r: 0 }], [{ k: "line", x: 50, y: 50, s: 56, r: 90 }], [{ k: "line", x: 50, y: 50, s: 56, r: 0 }, { k: "line", x: 50, y: 50, s: 56, r: 90 }]],
      [one("circle", "none", 50), [{ k: "dot", x: 50, y: 50 }], [...one("circle", "none", 50), { k: "dot", x: 50, y: 50 }]],
      [one("square", "none", 54), one("diamond", "none", 30), null],
    ]),
    options: O(one("square", "none", 54), [...one("square", "none", 54), ...one("circle", "none", 30)], [...one("square", "none", 54), ...one("diamond", "none", 30)], one("diamond", "none", 30)),
    answer: 2,
  },
  {
    id: "pt07", cat: "pattern", d: 2, prompt: MATRIX,
    figure: matrixSvg([
      [corner("TL"), corner("TR"), corner("BR")],
      [corner("BL"), corner("TL"), corner("TR")],
      [corner("BR"), corner("BL"), null],
    ]),
    options: O(corner("TR"), corner("TL"), corner("BL"), corner("BR")),
    answer: 1,
  },
  {
    id: "pt08", cat: "pattern", d: 2, prompt: MATRIX,
    figure: matrixSvg([
      [many(4, "circle", "solid"), many(1, "circle", "solid"), many(3, "circle", "solid")],
      [many(3, "square"), many(2, "square"), many(1, "square")],
      [many(4, "triangle"), many(2, "triangle"), null],
    ]),
    options: O(many(6, "triangle"), many(1, "triangle"), many(2, "circle"), many(2, "triangle")),
    answer: 3,
  },
  {
    id: "pt09", cat: "pattern", d: 3, prompt: MATRIX,
    figure: matrixSvg([
      [segs("T", "L"), segs("T", "R"), segs("L", "R")],
      [segs("D1", "B"), segs("D1", "D2"), segs("B", "D2")],
      [segs("T", "B", "L"), segs("B", "R"), null],
    ]),
    options: O(segs("T", "B", "L", "R"), segs("T", "L", "R"), segs("T", "L"), segs("L", "R", "B")),
    answer: 1,
  },
  {
    id: "pt10", cat: "pattern", d: 3, prompt: MATRIX,
    figure: matrixSvg([
      [arrows(1, 0), arrows(2, 90), arrows(3, 180)],
      [arrows(1, 90), arrows(2, 180), arrows(3, 270)],
      [arrows(1, 180), arrows(2, 270), null],
    ]),
    options: O(arrows(3, 90), arrows(2, 0), arrows(3, 180), arrows(3, 0)),
    answer: 3,
  },
  {
    id: "pt11", cat: "pattern", d: 3, prompt: MATRIX,
    figure: matrixSvg([
      [many(1, "triangle"), many(1, "square", "solid"), many(1, "hex", "red")],
      [many(2, "square", "red"), many(2, "hex"), many(2, "triangle", "solid")],
      [many(3, "hex", "solid"), many(3, "triangle", "red"), null],
    ]),
    options: O(many(3, "square", "red"), many(3, "hex"), many(2, "square"), many(3, "square")),
    answer: 3,
  },
  {
    id: "pt12", cat: "pattern", d: 3, prompt: MATRIX,
    figure: matrixSvg([
      [clock(0, 0), clock(90, 270), clock(180, 180)],
      [clock(45, 90), clock(135, 0), clock(225, 270)],
      [clock(90, 180), clock(180, 90), null],
    ]),
    options: O(clock(270, 180), clock(225, 0), clock(270, 0), clock(90, 0)),
    answer: 2,
  },
];

// ── Number sequences ──────────────────────────────────────────────────
const NEXT = "What comes next?";
const sequence: Question[] = [
  { id: "sq01", cat: "sequence", d: 1, prompt: `3 · 7 · 11 · 15 · ?\n${NEXT}`, options: T(18, 19, 21, 22), answer: 1 },
  { id: "sq02", cat: "sequence", d: 1, prompt: `81 · 27 · 9 · 3 · ?\n${NEXT}`, options: T(0, 1, 2, 1.5), answer: 1 },
  { id: "sq03", cat: "sequence", d: 1, prompt: `1 · 4 · 9 · 16 · 25 · ?\n${NEXT}`, options: T(30, 34, 36, 49), answer: 2 },
  { id: "sq04", cat: "sequence", d: 1, prompt: `2 · 6 · 18 · 54 · ?\n${NEXT}`, options: T(108, 72, 162, 216), answer: 2 },
  { id: "sq05", cat: "sequence", d: 2, prompt: `2 · 3 · 5 · 8 · 13 · ?\n${NEXT}`, options: T(18, 21, 20, 26), answer: 1 },
  { id: "sq06", cat: "sequence", d: 2, prompt: `1 · 2 · 6 · 24 · ?\n${NEXT}`, options: T(48, 96, 120, 72), answer: 2 },
  { id: "sq07", cat: "sequence", d: 2, prompt: `5 · 6 · 8 · 12 · 20 · ?\n${NEXT}`, options: T(28, 32, 36, 40), answer: 2 },
  { id: "sq08", cat: "sequence", d: 2, prompt: `11 · 13 · 17 · 19 · 23 · ?\n${NEXT}`, options: T(25, 27, 29, 31), answer: 2 },
  { id: "sq09", cat: "sequence", d: 3, prompt: `2 · 12 · 36 · 80 · 150 · ?\n${NEXT}`, options: T(216, 240, 252, 294), answer: 2 },
  { id: "sq10", cat: "sequence", d: 3, prompt: `7 · 10 · 16 · 28 · 52 · ?\n${NEXT}`, options: T(76, 88, 100, 104), answer: 2 },
  { id: "sq11", cat: "sequence", d: 3, prompt: `1 · 3 · 2 · 6 · 5 · 15 · ?\n${NEXT}`, options: T(14, 16, 30, 45), answer: 0 },
  { id: "sq12", cat: "sequence", d: 3, prompt: `4 · 6 · 12 · 14 · 28 · 30 · ?\n${NEXT}`, options: T(32, 56, 60, 62), answer: 2 },
];

// ── Logic ─────────────────────────────────────────────────────────────
const logic: Question[] = [
  { id: "lg01", cat: "logic", d: 1, prompt: "All velmers are silent. Oren is a velmer.\nWhich must be true?", options: T("Oren is silent", "Oren is not silent", "All silent things are velmers", "None of these"), answer: 0 },
  { id: "lg02", cat: "logic", d: 1, prompt: "If the lamp is lit, the door is open.\nThe door is closed. So…", options: T("The lamp is lit", "The lamp is not lit", "The door will open", "Nothing follows"), answer: 1 },
  { id: "lg03", cat: "logic", d: 1, prompt: "Ana is taller than Ben. Ben is taller than Cyr.\nWho is shortest?", options: T("Ana", "Ben", "Cyr", "Cannot tell"), answer: 2 },
  { id: "lg04", cat: "logic", d: 1, prompt: "What day is two days before the day after Thursday?", options: T("Tuesday", "Wednesday", "Thursday", "Friday"), answer: 1 },
  { id: "lg05", cat: "logic", d: 2, prompt: "Some scribes are liars. All liars wear black.\nWhich must be true?", options: T("All scribes wear black", "Some scribes wear black", "No scribe wears black", "All who wear black lie"), answer: 1 },
  { id: "lg06", cat: "logic", d: 2, prompt: "Ira sits left of Jo. Kel sits right of Jo. Mo sits left of Ira.\nWho is second from the left?", options: T("Mo", "Ira", "Jo", "Kel"), answer: 1 },
  { id: "lg07", cat: "logic", d: 2, prompt: "No ravens are white. Some birds are white.\nWhich must be true?", options: T("Some birds are not ravens", "Some ravens are birds", "No birds are ravens", "All white things are birds"), answer: 0 },
  { id: "lg08", cat: "logic", d: 2, prompt: "Vael is Rhen's brother. Rhen is Sora's mother.\nWhat is Vael to Sora?", options: T("Father", "Cousin", "Uncle", "Brother"), answer: 2 },
  { id: "lg09", cat: "logic", d: 3, prompt: "Of two guards, one always lies and one always tells the truth.\nThe first says: “We are both liars.”", options: T("Both lie", "First lies, second tells truth", "First tells truth, second lies", "Cannot tell"), answer: 1 },
  { id: "lg10", cat: "logic", d: 3, prompt: "Three boxes are labelled INK, QUILLS and MIXED. Every label is wrong.\nYou draw one item from MIXED: a quill.\nWhat is in the box labelled INK?", options: T("Ink", "Quills", "Mixed", "Cannot tell"), answer: 2 },
  { id: "lg11", cat: "logic", d: 3, prompt: "A clock reads 3:15.\nWhat is the smaller angle between its hands?", options: T("0°", "7.5°", "15°", "22.5°"), answer: 1 },
  { id: "lg12", cat: "logic", d: 3, prompt: "Every Thursday, it rains. It is raining today.\nWhich must be true?", options: T("Today is Thursday", "Today is not Thursday", "Tomorrow it will rain", "None of these must be true"), answer: 3 },
];

// ── Verbal analogies ──────────────────────────────────────────────────
const A = (a: string, b: string, c: string) => `${a} is to ${b}\nas ${c} is to…`;
const verbal: Question[] = [
  { id: "vb01", cat: "verbal", d: 1, prompt: A("Hand", "glove", "foot"), options: T("Toe", "Sock", "Leg", "Step"), answer: 1 },
  { id: "vb02", cat: "verbal", d: 1, prompt: A("Bird", "nest", "bee"), options: T("Honey", "Flower", "Hive", "Sting"), answer: 2 },
  { id: "vb03", cat: "verbal", d: 1, prompt: A("Hot", "cold", "early"), options: T("Late", "Soon", "Morning", "Quick"), answer: 0 },
  { id: "vb04", cat: "verbal", d: 1, prompt: A("Pen", "write", "knife"), options: T("Sharp", "Blade", "Kitchen", "Cut"), answer: 3 },
  { id: "vb05", cat: "verbal", d: 2, prompt: A("Author", "novel", "composer"), options: T("Orchestra", "Symphony", "Piano", "Melody"), answer: 1 },
  { id: "vb06", cat: "verbal", d: 2, prompt: A("Fish", "school", "wolf"), options: T("Den", "Howl", "Pack", "Forest"), answer: 2 },
  { id: "vb07", cat: "verbal", d: 2, prompt: A("Thermometer", "temperature", "barometer"), options: T("Altitude", "Pressure", "Humidity", "Wind"), answer: 1 },
  { id: "vb08", cat: "verbal", d: 2, prompt: A("Seed", "tree", "spark"), options: T("Fire", "Light", "Match", "Ash"), answer: 0 },
  { id: "vb09", cat: "verbal", d: 3, prompt: A("Candid", "guarded", "lavish"), options: T("Generous", "Frugal", "Lush", "Careful"), answer: 1 },
  { id: "vb10", cat: "verbal", d: 3, prompt: A("Ephemeral", "lasting", "opaque"), options: T("Dark", "Solid", "Transparent", "Vague"), answer: 2 },
  { id: "vb11", cat: "verbal", d: 3, prompt: A("Archipelago", "island", "constellation"), options: T("Galaxy", "Sky", "Star", "Orbit"), answer: 2 },
  { id: "vb12", cat: "verbal", d: 3, prompt: A("Prodigal", "spend", "garrulous"), options: T("Talk", "Listen", "Laugh", "Argue"), answer: 0 },
];

// ── Spatial ───────────────────────────────────────────────────────────
const L4: Poly = { cells: [[0, 0], [0, 1], [0, 2], [1, 2]] };
const F5: Poly = { cells: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]] };
const P5: Poly = { cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]] };
const N5: Poly = { cells: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]] };
const H6: Poly = { cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]], dot: 0 };
const Y5: Poly = { cells: [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]], dot: 4 };
const S7: Poly = { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [1, 2]], dot: 0, red: 5 };
const K6: Poly = { cells: [[0, 0], [1, 0], [1, 1], [2, 1], [1, 2], [1, 3]], dot: 5 };

const ROTATED = "Which option is the shape above turned, not flipped?";
const MIRROR = "Which option is the shape above reflected in a vertical mirror?";
const NET = "Which pattern folds into a closed cube?";
const net = (cells: Array<[number, number]>): Poly => ({ cells });

const spatial: Question[] = [
  { id: "sp01", cat: "spatial", d: 1, prompt: ROTATED, figure: polySvg(L4), options: P(flip(L4), rot(L4, 1), flip(rot(L4, 1)), rot(flip(L4), 2)), answer: 1 },
  { id: "sp02", cat: "spatial", d: 1, prompt: MIRROR, figure: polySvg(F5), options: P(rot(F5, 1), rot(F5, 2), flip(F5), rot(flip(F5), 2)), answer: 2 },
  { id: "sp03", cat: "spatial", d: 1, prompt: MIRROR, figure: polySvg(P5), options: P(flip(P5), rot(P5, 2), rot(P5, 1), rot(flip(P5), 1)), answer: 0 },
  { id: "sp04", cat: "spatial", d: 1, prompt: ROTATED, figure: polySvg(N5), options: P(flip(N5), rot(flip(N5), 1), rot(flip(N5), 2), rot(N5, 2)), answer: 3 },
  { id: "sp05", cat: "spatial", d: 2, prompt: ROTATED, figure: polySvg(H6), options: P(rot(flip(H6), 1), rot(H6, 3), flip(H6), rot(flip(H6), 3)), answer: 1 },
  { id: "sp06", cat: "spatial", d: 2, prompt: MIRROR, figure: polySvg(Y5), options: P(rot(Y5, 2), rot(flip(Y5), 2), flip(Y5), rot(Y5, 1)), answer: 2 },
  {
    id: "sp07", cat: "spatial", d: 2, prompt: NET,
    options: P(
      net([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]),
      net([[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]]),
      net([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1]]),
      net([[1, 0], [1, 1], [1, 2], [1, 3], [0, 0], [0, 3]]),
    ),
    answer: 1,
  },
  {
    id: "sp08", cat: "spatial", d: 2,
    prompt: "A square sheet is folded in half, left onto right, and punched once.\nUnfolded, it looks like…",
    figure: foldSvg("half", [75, 30]),
    options: [[[75, 30]], [[25, 30], [75, 30]], [[25, 70], [75, 30]], [[75, 30], [75, 70]]].map((h) => ({ svg: sheetSvg(h as Array<[number, number]>) })),
    answer: 1,
  },
  { id: "sp09", cat: "spatial", d: 3, prompt: ROTATED, figure: polySvg(S7), options: P(rot(flip(S7), 1), flip(S7), rot(S7, 1), rot(flip(S7), 3)), answer: 2 },
  {
    id: "sp10", cat: "spatial", d: 3, prompt: NET,
    options: P(
      net([[0, 0], [1, 0], [2, 0], [1, 1], [2, 1], [3, 1]]),
      net([[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]]),
      net([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]]),
      net([[1, 0], [1, 1], [1, 2], [1, 3], [2, 1], [2, 2]]),
    ),
    answer: 2,
  },
  {
    id: "sp11", cat: "spatial", d: 3,
    prompt: "A square sheet is folded left onto right, then top onto bottom, and punched once.\nUnfolded, it looks like…",
    figure: foldSvg("quarter", [65, 80]),
    options: [
      [[35, 80], [65, 80]],
      [[65, 20], [65, 80]],
      [[35, 20], [65, 20], [35, 80], [65, 80]],
      [[35, 20], [65, 80]],
    ].map((h) => ({ svg: sheetSvg(h as Array<[number, number]>) })),
    answer: 2,
  },
  {
    id: "sp12", cat: "spatial", d: 3, prompt: "Three of these are the same shape, turned. Which one is different?",
    options: P(rot(K6, 1), rot(K6, 2), flip(rot(K6, 1)), rot(K6, 3)),
    answer: 2,
  },
];

export const BANK: Question[] = [...pattern, ...sequence, ...logic, ...verbal, ...spatial];
export const BY_ID = new Map(BANK.map((q) => [q.id, q]));
export const CATEGORIES: Category[] = ["pattern", "sequence", "logic", "verbal", "spatial"];
