/**
 * One solid shape that reads A from the side, D from the front and K from
 * above, and how it is drawn.
 *
 * The shape is what is left of a cube after cutting all three letters through
 * it. It is kept as the small cells of its surface, each with the direction it
 * faces, and drawn onto a canvas with a depth buffer. No library: a 3D engine
 * would be many times the size of the rest of the page.
 *
 * @module home
 */

type Vec = [number, number, number];
type Pt = [number, number];

interface Solid {
  n: number;
  /** x, y, u, which letter's wall, then the direction it faces. Seven per cell. */
  cells: Float32Array;
  shadows: HTMLCanvasElement[];
}

export interface RoomColors {
  walls: [string, string, string];
  shadows: [string, string, string];
  dark: [Vec, Vec, Vec];
  lit: [Vec, Vec, Vec];
  /** A letter seen straight on, from its top to its foot. */
  face: [string, string];
}

export const LIGHT_ROOM: RoomColors = {
  walls: ["#ece6f6", "#f8f5fc", "#dfd6ee"],
  shadows: ["#c9bce2", "#dacfec", "#b9a8d8"],
  dark: [[140, 116, 188], [214, 160, 78], [46, 23, 72]],
  lit: [[216, 203, 238], [252, 222, 162], [98, 62, 142]],
  face: ["#64399a", "#3f2160"],
};

export const DARK_ROOM: RoomColors = {
  walls: ["#2a1f3d", "#1f172e", "#35284c"],
  shadows: ["#191126", "#140e1e", "#20162f"],
  dark: [[118, 94, 168], [196, 142, 62], [70, 44, 104]],
  lit: [[214, 200, 238], [250, 216, 150], [134, 98, 182]],
  face: ["#eadffb", "#b797e6"],
};

const SHADOW_SIZE = 480;
const SHADOW_PAD = 60;
const FACE_SIZE = 1200;

function nearLine(x: number, y: number, a: number, b: number, c: number, d: number, width: number) {
  const dx = c - a;
  const dy = d - b;
  const t = ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy);
  return Math.hypot(x - a - t * dx, y - b - t * dy) <= width / 2;
}

/** The letters, as "is this point inside", over a unit square with y up. */
export const LETTERS: ((x: number, y: number) => boolean)[] = [
  // D
  (x, y) =>
    x < 0.27 ||
    (x < 0.42
      ? y < 0.25 || y > 0.75
      : ((x - 0.42) / 0.58) ** 2 + ((y - 0.5) / 0.5) ** 2 <= 1 &&
        ((x - 0.42) / 0.31) ** 2 + ((y - 0.5) / 0.25) ** 2 >= 1),
  // A
  (x, y) => {
    const half = 0.5 - 0.3 * y;
    const a = Math.abs(x - 0.5);
    // The feet are wider than the top. Any thinner and the D loses a corner.
    return a <= half && (a >= half - (0.37 - 0.19 * y) || (y > 0.2 && y < 0.42) || y > 0.8);
  },
  // K
  (x, y) =>
    x < 0.27 ||
    nearLine(x, y, 0.15, 0.45, 1.05, 0.81, 0.3) ||
    nearLine(x, y, 0.15, 0.55, 1.05, 0.19, 0.3),
];

function letterGrid(n: number, letter: (x: number, y: number) => boolean) {
  const m = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m[i * n + j] = letter((i + 0.5) / n, (j + 0.5) / n) ? 1 : 0;
  return m;
}

/** For every cell on a letter's edge, the direction that edge faces. */
function edges(n: number, m: Uint8Array) {
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && m[i * n + j] === 1;
  const reach = Math.round(n / 40);
  const out = new Map<number, Pt>();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!on(i, j) || (on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1))) continue;
      let a = 0;
      let b = 0;
      for (let p = -reach; p <= reach; p++) {
        for (let q = -reach; q <= reach; q++) {
          if (!on(i + p, j + q)) { a += p; b += q; }
        }
      }
      const l = Math.hypot(a, b) || 1;
      out.set(i * n + j, [a / l, b / l]);
    }
  }
  return out;
}

export function surfaceCells(n: number): Float32Array {
  const masks = LETTERS.map((l) => letterGrid(n, l));
  const walls = masks.map((m) => edges(n, m));
  const cells: number[] = [];
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      if (!masks[0][x * n + y]) continue;
      for (let u = 0; u < n; u++) {
        if (!masks[1][u * n + y] || !masks[2][x * n + u]) continue;
        const d = walls[0].get(x * n + y);
        const a = walls[1].get(u * n + y);
        const k = walls[2].get(x * n + u);
        if (d) cells.push(x, y, u, 0, d[0], d[1], 0);
        if (a) cells.push(x, y, u, 1, 0, a[1], -a[0]);
        if (k) cells.push(x, y, u, 2, k[0], 0, -k[1]);
      }
    }
  }
  return new Float32Array(cells);
}

function flatLetter(letter: (x: number, y: number) => boolean, size: number, colors?: [string, string]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  if (colors) {
    const down = g.createLinearGradient(0, 0, 0, size);
    down.addColorStop(0, colors[0]);
    down.addColorStop(1, colors[1]);
    g.fillStyle = down;
  }
  for (let i = 0; i < size; i++) {
    let from = -1;
    for (let j = 0; j <= size; j++) {
      const inside = j < size && letter((i + 0.5) / size, 1 - (j + 0.5) / size);
      if (inside && from < 0) from = j;
      if (!inside && from >= 0) { g.fillRect(i, from, 1, j - from); from = -1; }
    }
  }
  return c;
}

const faces = new Map<string, HTMLCanvasElement>();

function letterFace(l: number, colors: [string, string]) {
  const key = `${l}:${colors[0]}`;
  let c = faces.get(key);
  if (!c) faces.set(key, (c = flatLetter(LETTERS[l], FACE_SIZE, colors)));
  return c;
}

function softShadow(letter: (x: number, y: number) => boolean, color: string) {
  const c = flatLetter(letter, SHADOW_SIZE);
  const out = document.createElement("canvas");
  out.width = out.height = SHADOW_SIZE + SHADOW_PAD * 2;
  const h = out.getContext("2d")!;
  // Draw off the edge and keep only the blurred shadow. Safari has no canvas filter.
  h.shadowColor = color;
  h.shadowBlur = 22;
  h.shadowOffsetX = 2000;
  h.drawImage(c, SHADOW_PAD - 2000, SHADOW_PAD);
  return out;
}

const built = new Map<string, Solid>();

/** Coarse while it turns, fine once it stops. Each is built once. */
function solid(n: number, colors: RoomColors): Solid {
  const key = `${n}:${colors.shadows[0]}`;
  let s = built.get(key);
  if (!s) {
    const same = [...built.values()].find((b) => b.n === n);
    s = { n, cells: same?.cells ?? surfaceCells(n), shadows: LETTERS.map((l, i) => softShadow(l, colors.shadows[i])) };
    built.set(key, s);
  }
  return s;
}

let scratch: HTMLCanvasElement | null = null;

export interface View {
  /** 0 is the front (D), 90 the side (A). */
  yaw: number;
  /** 0 is level, 90 is straight down (K). */
  pitch: number;
}

export function paintRoom(
  canvas: HTMLCanvasElement,
  { yaw, pitch }: View,
  { cx, cy, size }: { cx: number; cy: number; size: number },
  colors: RoomColors,
  fine: boolean,
) {
  const g = canvas.getContext("2d");
  if (!g || size < 1) return;
  const s = solid(fine ? 240 : 130, colors);
  const { n } = s;
  const W = canvas.width;
  const H = canvas.height;
  const k = size;

  const angle = (v: number) => (Math.min(89.9, Math.max(0.1, v)) * Math.PI) / 180;
  const ct = Math.cos(angle(yaw)), st = Math.sin(angle(yaw));
  const cp = Math.cos(angle(pitch)), sp = Math.sin(angle(pitch));
  const right: Vec = [ct, 0, -st];
  const up: Vec = [-st * sp, cp, -ct * sp];
  const toward: Vec = [st * cp, sp, ct * cp];
  const lo = -0.62;
  const mid = 0.25;
  const at = (x: number, y: number, z: number): Pt => [
    cx + k * ((x - mid) * right[0] + (z - mid) * right[2]),
    cy - k * ((x - mid) * up[0] + (y - mid) * up[1] + (z - mid) * up[2]),
  ];

  // The three walls meet in a corner and run on past the edges of the page.
  const corner = at(lo, lo, lo);
  const ray = (axis: number): Pt => {
    const l = Math.hypot(right[axis], up[axis]);
    return [(right[axis] / l) * 9e3, (-up[axis] / l) * 9e3];
  };
  const wall = (color: string, a: Pt, b: Pt, shadow: HTMLCanvasElement, o: Vec, pa: Vec, pb: Vec) => {
    const far = 2e4 / (Math.hypot(a[0] + b[0], a[1] + b[1]) || 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.moveTo(corner[0], corner[1]);
    g.lineTo(corner[0] + a[0], corner[1] + a[1]);
    g.lineTo(corner[0] + (a[0] + b[0]) * far, corner[1] + (a[1] + b[1]) * far);
    g.lineTo(corner[0] + b[0], corner[1] + b[1]);
    g.closePath();
    g.fillStyle = color;
    g.strokeStyle = color;
    g.fill();
    g.stroke();

    const O = at(...o), A = at(...pa), B = at(...pb);
    const facing = Math.abs((A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0])) / k / k;
    // A wall seen nearly edge on would show its shadow as a stray line.
    const seen = Math.min(1, Math.max(0, (facing - 0.08) / 0.22));
    if (!seen) return;
    const m = SHADOW_SIZE;
    g.globalAlpha = seen;
    g.setTransform((A[0] - O[0]) / m, (A[1] - O[1]) / m, (B[0] - O[0]) / m, (B[1] - O[1]) / m, O[0], O[1]);
    g.drawImage(shadow, -SHADOW_PAD, -SHADOW_PAD);
    g.globalAlpha = 1;
  };
  const X = ray(0), Y = ray(1), Z = ray(2);
  wall(colors.walls[0], X, Y, s.shadows[0], [0, 1, lo], [1, 1, lo], [0, 0, lo]);
  wall(colors.walls[1], Y, Z, s.shadows[1], [lo, 1, 1], [lo, 1, 0], [lo, 0, 1]);
  wall(colors.walls[2], Z, X, s.shadows[2], [0, lo, 0], [1, lo, 0], [0, lo, 1]);
  g.setTransform(1, 0, 0, 1, 0, 0);

  // Straight on, the walls of all three letters show at once and cut the one
  // being looked at into bands. So over the last few degrees its own shape comes
  // in on top, in one colour.
  const fronts: [number, Vec, Vec, Vec][] = [
    [toward[2], [0, 1, 1], [1, 1, 1], [0, 0, 1]],
    [toward[0], [1, 1, 1], [1, 1, 0], [1, 0, 1]],
    [toward[1], [0, 1, 0], [1, 1, 0], [0, 1, 1]],
  ];
  const awayFrom = (facing: number) => (Math.acos(Math.min(1, facing)) * 180) / Math.PI;
  const settled = fronts.some(([facing]) => awayFrom(facing) < 0.3);

  const x0 = Math.max(0, Math.floor(cx - k * 1.4));
  const y0 = Math.max(0, Math.floor(cy - k * 1.4));
  const w = Math.min(W, Math.ceil(cx + k * 1.4)) - x0;
  const h = Math.min(H, Math.ceil(cy + k * 1.4)) - y0;
  if (w < 1 || h < 1) return;

  const over = fine ? 2 : 1;
  scratch ??= document.createElement("canvas");
  scratch.width = w * over;
  scratch.height = h * over;
  const ww = scratch.width, hh = scratch.height;
  const og = scratch.getContext("2d")!;
  const image = og.createImageData(ww, hh);
  const px = new Uint32Array(image.data.buffer);
  const depth = new Float32Array(ww * hh).fill(-9);
  const dot = Math.ceil(((k * over) / n) * 1.5);
  const c = s.cells;

  // At rest the letter covers the solid, which would only show as a thin rim.
  for (let i = settled ? c.length : 0; i < c.length; i += 7) {
    const nx = c[i + 4], ny = c[i + 5], nz = c[i + 6];
    const face = nx * toward[0] + ny * toward[1] + nz * toward[2];
    if (face < 0.02) continue;
    const x = (c[i] + 0.5) / n, y = (c[i + 1] + 0.5) / n, z = 1 - (c[i + 2] + 0.5) / n;
    const m = c[i + 3];
    const q = at(x, y, z);
    // The last term settles which letter wins where two walls share a face.
    const d = x * toward[0] + y * toward[1] + z * toward[2] + face * 0.004 + (2 - m) * 0.0035;
    const light = 0.34 + 0.34 * (nx * 0.25 + ny * 0.85 + nz * 0.5) + 0.34 * y + 0.12 * (x + z - 1);
    const l = Math.min(1, Math.max(0, light));
    const a = colors.dark[m], b = colors.lit[m];
    const color =
      ((255 << 24) |
        ((a[2] + (b[2] - a[2]) * l) << 16) |
        ((a[1] + (b[1] - a[1]) * l) << 8) |
        (a[0] + (b[0] - a[0]) * l)) >>> 0;
    const left = Math.round((q[0] - x0) * over - dot / 2);
    const top = Math.round((q[1] - y0) * over - dot / 2);
    if (left < 0 || top < 0 || left + dot > ww || top + dot > hh) continue;
    for (let v = top; v < top + dot; v++) {
      for (let u = left; u < left + dot; u++) {
        const o = v * ww + u;
        if (d > depth[o]) { depth[o] = d; px[o] = color; }
      }
    }
  }
  og.putImageData(image, 0, 0);
  g.imageSmoothingQuality = "high";
  g.drawImage(scratch, x0, y0, w, h);

  fronts.forEach(([facing, o, pa, pb], l) => {
    const shown = Math.min(1, Math.max(0, (7 - awayFrom(facing)) / 6));
    if (!shown) return;
    const O = at(...o), A = at(...pa), B = at(...pb);
    const m = FACE_SIZE;
    g.globalAlpha = shown * shown * (3 - 2 * shown);
    g.setTransform((A[0] - O[0]) / m, (A[1] - O[1]) / m, (B[0] - O[0]) / m, (B[1] - O[1]) / m, O[0], O[1]);
    g.drawImage(letterFace(l, colors.face), 0, 0);
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  });
}
