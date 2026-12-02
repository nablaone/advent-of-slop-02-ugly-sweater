// Knits a tactical ugly sweater on a stitch grid and draws it on a canvas.

export const COLS = 150;
export const ROWS = 165;

// ---------- seeded value noise ----------

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fbm(x: number, y: number, seed: number): number {
  let sum = 0;
  let amp = 0.6;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < 3; o++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + o * 101);
    norm += amp;
    amp *= 0.45;
    freq *= 2.1;
  }
  return sum / norm;
}

// ---------- camouflage ----------

interface Layer {
  color: number;
  scale: number; // stitches per noise cell
  stretch?: number; // >1 makes blobs wider than tall
  threshold: number;
  band?: number; // draw only a thin contour around the threshold
}

export interface Camo {
  id: string;
  name: string;
  note: string;
  palette: string[];
  base: number;
  layers: Layer[];
  pixel?: number; // quantize to blocks of this many stitches
  rib: number; // palette index for cuffs, hem and collar
  ink?: Partial<Record<'W' | 'R', string>>; // motif colours that would vanish on this camo
  panel?: { bg: string; fg: string }; // the quote panel, when cream does not work
}

export const CAMOS: Camo[] = [
  {
    id: 'rys',
    name: 'Ryś',
    note: 'K-03 Ryś style: five colours, soft irregular blobs. Poland, 2026.',
    palette: ['#bcae85', '#8e8b5d', '#5d6340', '#7c5b3a', '#38362a'],
    base: 0,
    layers: [
      { color: 1, scale: 20, stretch: 1.2, threshold: 0.5 },
      { color: 2, scale: 13, stretch: 1.1, threshold: 0.58 },
      { color: 3, scale: 9, stretch: 1.4, threshold: 0.63 },
      { color: 4, scale: 5, threshold: 0.7 },
    ],
    rib: 4,
  },
  {
    id: 'woodland',
    name: 'Woodland',
    note: 'M81 Woodland style: big green, brown and khaki blobs with black branches.',
    palette: ['#a99f74', '#4f5b31', '#6e4b2c', '#1e1d18'],
    base: 1,
    layers: [
      { color: 0, scale: 15, stretch: 1.9, threshold: 0.6 },
      { color: 2, scale: 17, stretch: 1.9, threshold: 0.57 },
      { color: 3, scale: 11, stretch: 2.2, threshold: 0.5, band: 0.03 },
      { color: 3, scale: 7, stretch: 2, threshold: 0.73 },
    ],
    rib: 3,
  },
  {
    id: 'pantera',
    name: 'Pantera',
    note: 'wz. 93 Pantera style: the Polish classic Ryś replaces.',
    palette: ['#8b9365', '#3f4c2d', '#6a4a2f', '#20201a'],
    base: 0,
    layers: [
      { color: 1, scale: 11, stretch: 1.7, threshold: 0.54 },
      { color: 2, scale: 10, stretch: 1.7, threshold: 0.6 },
      { color: 3, scale: 6, stretch: 2.2, threshold: 0.69 },
    ],
    rib: 1,
  },
  {
    id: 'digital',
    name: 'Digital',
    note: 'Digital woodland style: the same blobs, cut into square pixels.',
    palette: ['#8a8463', '#5a5c3c', '#4a3c2b', '#1f1f19'],
    base: 1,
    layers: [
      { color: 0, scale: 12, stretch: 1.5, threshold: 0.58 },
      { color: 2, scale: 11, stretch: 1.5, threshold: 0.6 },
      { color: 3, scale: 7, stretch: 1.6, threshold: 0.68 },
    ],
    pixel: 3,
    rib: 3,
  },
  {
    id: 'winter',
    name: 'Winter',
    note: 'Snow camo: for the North Pole special forces.',
    palette: ['#eef0ec', '#c8ccc7', '#8f948f', '#5c615c'],
    base: 0,
    layers: [
      { color: 1, scale: 16, stretch: 1.4, threshold: 0.55 },
      { color: 2, scale: 10, stretch: 1.6, threshold: 0.64 },
      { color: 3, scale: 6, stretch: 1.8, threshold: 0.74 },
    ],
    rib: 3,
    ink: { W: '#1f6b34' },
    panel: { bg: '#2a3a2a', fg: '#f4efe2' },
  },
  {
    id: 'multi',
    name: 'Multi-terrain',
    note: 'Multi-terrain style: six soft colours, made to work almost anywhere.',
    palette: ['#a89c78', '#d2c6a2', '#7e7b53', '#8b6e4b', '#5c5e3e', '#3d392b'],
    base: 0,
    layers: [
      { color: 2, scale: 18, stretch: 1.3, threshold: 0.52 },
      { color: 3, scale: 12, stretch: 1.2, threshold: 0.6 },
      { color: 4, scale: 9, stretch: 1.3, threshold: 0.63 },
      { color: 1, scale: 5, threshold: 0.7 },
      { color: 5, scale: 4, stretch: 1.5, threshold: 0.74 },
    ],
    rib: 5,
  },
  {
    id: 'flecktarn',
    name: 'Flecktarn',
    note: 'Flecktarn style: thousands of little spots in five colours. Germany.',
    palette: ['#8d9068', '#59683b', '#3c4a2b', '#6b4b2f', '#1f1f1a'],
    base: 0,
    layers: [
      { color: 1, scale: 4.5, threshold: 0.54 },
      { color: 2, scale: 3.5, threshold: 0.6 },
      { color: 3, scale: 3, threshold: 0.64 },
      { color: 4, scale: 2.5, threshold: 0.7 },
    ],
    rib: 2,
  },
  {
    id: 'tiger',
    name: 'Tiger stripe',
    note: 'Tiger stripe style: long thin brush strokes. Vietnam war era.',
    palette: ['#9a9a68', '#4c5a33', '#2e3a22', '#1b1a14'],
    base: 0,
    layers: [
      { color: 1, scale: 9, stretch: 4, threshold: 0.52 },
      { color: 2, scale: 6, stretch: 5, threshold: 0.6 },
      { color: 3, scale: 5, stretch: 6, threshold: 0.66 },
    ],
    rib: 3,
  },
  {
    id: 'desert',
    name: 'Desert',
    note: 'Three-colour desert style: sand, tan and brown. No snow expected.',
    palette: ['#d8c8a2', '#b49b72', '#8b7457'],
    base: 0,
    layers: [
      { color: 1, scale: 16, stretch: 2, threshold: 0.54 },
      { color: 2, scale: 12, stretch: 2.2, threshold: 0.6 },
    ],
    rib: 2,
  },
  {
    id: 'urban',
    name: 'Urban',
    note: 'Urban grey: for operations in shopping malls during the Christmas rush.',
    palette: ['#bfc2c3', '#8a8e91', '#575b5e', '#2b2e30'],
    base: 0,
    layers: [
      { color: 1, scale: 14, stretch: 1.6, threshold: 0.54 },
      { color: 2, scale: 9, stretch: 1.8, threshold: 0.62 },
      { color: 3, scale: 6, stretch: 2, threshold: 0.7 },
    ],
    pixel: 2,
    rib: 3,
  },
  {
    id: 'santa',
    name: 'Santa',
    note: "Santa's own pattern: red, white and coal black. Not NATO standard.",
    palette: ['#b5172a', '#e9e3d6', '#7d0f1c', '#2a0d10'],
    base: 0,
    layers: [
      { color: 2, scale: 15, stretch: 1.5, threshold: 0.55 },
      { color: 1, scale: 10, stretch: 1.5, threshold: 0.63 },
      { color: 3, scale: 6, stretch: 1.8, threshold: 0.71 },
    ],
    rib: 1,
    ink: { R: '#1f6b34' },
  },
];

function lerpHex(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const na = parseInt(a.slice(1), 16);
  const nb = parseInt(b.slice(1), 16);
  let out = 0;
  for (const sh of [16, 8, 0]) {
    const ca = (na >> sh) & 255;
    const cb = (nb >> sh) & 255;
    out |= Math.round(ca + (cb - ca) * t) << sh;
  }
  return `#${out.toString(16).padStart(6, '0')}`;
}

function camoColor(camo: Camo, x: number, y: number, seed: number): string {
  if (camo.pixel) {
    x = Math.floor(x / camo.pixel) * camo.pixel;
    y = Math.floor(y / camo.pixel) * camo.pixel;
  }
  let color = camo.base;
  camo.layers.forEach((l, i) => {
    const n = fbm(x / (l.scale * (l.stretch ?? 1)), y / l.scale, seed + i * 7919);
    const hit = l.band ? Math.abs(n - l.threshold) < l.band : n > l.threshold;
    if (hit) color = l.color;
  });
  return camo.palette[color] ?? '#000';
}

// ---------- silhouette ----------

type Pt = [number, number];

const OUTLINE: Pt[] = [
  [56, 13], [34, 19], [10, 60], [2, 136], [18, 139], [33, 62], [33, 163],
  [116, 163], [116, 62], [131, 139], [147, 136], [139, 60], [115, 19], [93, 13],
];
const NECK = { cx: 74.5, cy: 6, r: 15, collar: 5 };

function inside(poly: Pt[], x: number, y: number): boolean {
  let inPoly = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inPoly = !inPoly;
  }
  return inPoly;
}

function lerpY(a: Pt, b: Pt, x: number): number {
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

type Part = 'none' | 'body' | 'rib';

function part(x: number, y: number): Part {
  const cx = x + 0.5;
  const cy = y + 0.5;
  if (!inside(OUTLINE, cx, cy)) return 'none';
  const d = Math.hypot((cx - NECK.cx) / 1.15, cy - NECK.cy);
  if (d < NECK.r) return 'none';
  if (d < NECK.r + NECK.collar) return 'rib';
  if (cy > 154) return 'rib';
  if (cx < 33 && cy > lerpY([2, 136], [18, 139], cx) - 9) return 'rib';
  if (cx > 116 && cy > lerpY([131, 139], [147, 136], cx) - 9) return 'rib';
  return 'body';
}

// ---------- motifs ----------

const INK = {
  W: '#f4efe2',
  R: '#c3172a',
  G: '#e2b33c',
  K: '#1b1a15',
  B: '#4a2c1a',
  E: '#1f6b34',
};

const SNOWFLAKE = [
  '....W....',
  '.W..W..W.',
  '..W.W.W..',
  '...WWW...',
  'WWWWRWWWW',
  '...WWW...',
  '..W.W.W..',
  '.W..W..W.',
  '....W....',
];

const TREE = [
  '.....G.....',
  '....GGG....',
  '.....G.....',
  '....WWW....',
  '...WRWWW...',
  '..WWWWWRW..',
  '...WWWWW...',
  '..WRWWWWW..',
  '.WWWWWRWWW.',
  'WWRWWWWWWRW',
  '.....B.....',
  '.....B.....',
];

const TANK = [
  '.....W............',
  '......RR..........',
  '.....RRRR.........',
  '....WWWWWW........',
  '....GGGGGGGGGGGGGG',
  '...GGGGGGG........',
  '.GGGGGGGGGGGGG....',
  'GKGKGKGKGKGKGKG...',
  '.GGGGGGGGGGGGG....',
];

const GRENADE = [
  '...GGG...',
  '..G...G..',
  '...GGG...',
  '..RRRRR..',
  '.RWRRRRR.',
  'RWRKRRKRR',
  'RRRRRRRRR',
  'RRKRRKRRR',
  '.RRRRRRR.',
  '..RRRRR..',
];

const FONT: Record<string, string[]> = {
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  C: ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  G: ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXX.'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  I: ['.XXX.', '..X..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  V: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
  '-': ['.....', '.....', '.....', 'XXXXX', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.XX..', '.XX..'],
};

type Grid = (string | null)[][];

function at(grid: Grid, x: number, y: number): string | null {
  return grid[y]?.[x] ?? null;
}

// Recolours a stitch, but only where the sweater has one.
function put(grid: Grid, x: number, y: number, color: string): void {
  const row = grid[y];
  if (row !== undefined && row[x] != null) row[x] = color;
}

function stamp(grid: Grid, sprite: string[], x0: number, y0: number, map: Record<string, string | undefined> = INK): void {
  sprite.forEach((row, dy) => {
    [...row].forEach((ch, dx) => {
      const color = map[ch];
      if (color !== undefined) put(grid, x0 + dx, y0 + dy, color);
    });
  });
}

function textWidth(text: string): number {
  return [...text].reduce((w, ch) => w + (ch === ' ' ? 4 : 6), -1);
}

function write(grid: Grid, text: string, y: number, color: string): void {
  let x = Math.round(74.5 - textWidth(text) / 2);
  for (const ch of text) {
    if (ch === ' ') {
      x += 4;
      continue;
    }
    stamp(grid, FONT[ch] ?? [], x, y, { X: color });
    x += 6;
  }
}

function zigzag(grid: Grid, y: number, color: string, from = 0, to = COLS): void {
  for (let x = from; x < to; x++) {
    const p = x % 4;
    put(grid, x, y + (p === 0 ? 0 : p === 2 ? 2 : 1), color);
  }
}

// ---------- knitting ----------

export interface Knit {
  colors: Grid;
  rib: boolean[][];
}

export const QUOTE = ['NOW I HAVE A', 'MACHINE GUN.', 'HO-HO-HO.'] as const;

// Knits camo `a` turning into camo `b`: at `t` = 0 it is all a, at 1 all b. In between, patches of b grow
// inside a, and the two palettes drift towards each other.
export function knit(a: Camo, b: Camo, t: number, seed: number): Knit {
  const maskAt = (x: number, y: number): number => fbm(x / 16, y / 16, seed + 4242);
  const masks: number[] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (part(x, y) === 'body') masks.push(maskAt(x, y));
  masks.sort((p, q) => p - q);
  const cut = t <= 0 ? -1 : t >= 1 ? 2 : (masks[Math.floor(t * (masks.length - 1))] ?? 0.5);
  const ribColor = lerpHex(a.palette[a.rib] ?? '#000', b.palette[b.rib] ?? '#000', t);

  const colors: Grid = [];
  const rib: boolean[][] = [];
  for (let y = 0; y < ROWS; y++) {
    const colorRow: (string | null)[] = [];
    const ribRow: boolean[] = [];
    for (let x = 0; x < COLS; x++) {
      const p = part(x, y);
      ribRow.push(p === 'rib');
      if (p === 'none') colorRow.push(null);
      else if (p === 'rib') colorRow.push(ribColor);
      else {
        const patch = Math.max(0, Math.min(1, (cut - maskAt(x, y)) / 0.05 + 0.5));
        const w = 0.75 * patch + 0.25 * t;
        const ca = w < 1 ? camoColor(a, x, y, seed) : '#000000';
        const cb = w > 0 ? camoColor(b, x, y, seed) : '#000000';
        colorRow.push(lerpHex(ca, cb, w));
      }
    }
    colors.push(colorRow);
    rib.push(ribRow);
  }
  const isRib = (x: number, y: number): boolean => rib[y]?.[x] === true;

  // motifs follow whichever camo is the bigger part
  const main = t < 0.5 ? a : b;
  const motif = { ...INK, ...main.ink };

  // stripe in the hem ribbing
  for (let x = 0; x < COLS; x++) {
    put(colors, x, 158, motif.R);
    put(colors, x, 159, motif.R);
  }

  // yoke: snowflakes between zigzags, across sleeves too
  zigzag(colors, 26, motif.R);
  zigzag(colors, 29, motif.W);
  for (let x = -2; x < COLS; x += 13) stamp(colors, SNOWFLAKE, x, 33, motif);
  zigzag(colors, 43, motif.W);
  zigzag(colors, 46, motif.R);

  // the quote, on a cream panel
  const light = main.panel?.bg ?? '#efe5cb';
  const ink = main.panel?.fg ?? INK.K;
  for (let y = 62; y <= 101; y++) {
    for (let x = 37; x <= 112; x++) if (!isRib(x, y)) put(colors, x, y, light);
  }
  zigzag(colors, 58, motif.R, 33, 117);
  zigzag(colors, 103, motif.R, 33, 117);
  write(colors, QUOTE[0], 66, ink);
  write(colors, QUOTE[1], 77, ink);
  write(colors, QUOTE[2], 90, INK.R);

  // grenade baubles on the sleeves
  stamp(colors, GRENADE, 13, 84);
  stamp(colors, GRENADE, 127, 84);

  // Christmas trees and tanks in Santa hats
  zigzag(colors, 112, INK.G, 33, 117);
  stamp(colors, TREE, 34, 120, motif);
  stamp(colors, TANK, 48, 123);
  stamp(colors, TREE, 69, 120, motif);
  stamp(colors, TANK, 83, 123);
  stamp(colors, TREE, 104, 120, motif);
  zigzag(colors, 136, INK.G, 33, 117);

  return { colors, rib };
}

// ---------- drawing ----------

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number): number => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export const STITCH_W = 8;
export const STITCH_H = 7;

export function draw(ctx: CanvasRenderingContext2D, k: Knit, seed: number): void {
  const w = STITCH_W;
  const h = STITCH_H;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // dark yarn behind the stitches, with a shadow under the whole sweater
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#16150f';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) if (at(k.colors, x, y) !== null) ctx.fillRect(x * w, y * h, w + 0.5, h + 0.5);
  }
  ctx.restore();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = at(k.colors, x, y);
      if (c === null) continue;
      const jitter = 0.9 + hash(x, y, seed ^ 0x5eed) * 0.2;
      const purl = k.rib[y]?.[x] === true && x % 2 === 1;
      const f = purl ? jitter * 0.62 : jitter;
      const cx = x * w + w / 2;
      const cy = y * h + h / 2;
      const rx = w * (purl ? 0.2 : 0.27);
      const ry = h * 0.66;
      for (const side of [-1, 1]) {
        const lx = cx + side * w * 0.22;
        ctx.beginPath();
        ctx.ellipse(lx, cy, rx, ry, side * -0.55, 0, Math.PI * 2);
        ctx.fillStyle = shade(c, f);
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(lx - side * 0.6, cy - h * 0.18, rx * 0.4, ry * 0.45, side * -0.55, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        ctx.fill();
      }
    }
  }
}
