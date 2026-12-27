/**
 * Where the points stand in each picture. There are 14,400 of them, one for every second of four hours,
 * and the same points build everything: the portrait, the missing letter and the four stories.
 *
 * All lengths are parts of the width of the box a picture stands in. x goes right, y down, z towards the visitor.
 */
export const COUNT = 14400;
/** Edge of the square texture that holds one value per point. */
export const SIDE = 120;
/** The portrait is cut into square cells, this many side by side. Every point is at home in one of them. */
export const CELLS = 115;
/** Height of the portrait in widths. */
export const PORTRAIT = 1993 / 1150;
/** Width of the letter I in heights. */
export const LETTER_I = 0.265;

/** Two texels per point: x, y, z, radius and shade (0 ink, 1 wall), phase (below 0: none), order (0 first, 1 last), side. */
export interface Formation {
  place: Float32Array;
  extra: Float32Array;
}

interface Dot {
  x: number;
  y: number;
  z?: number;
  r: number;
  shade?: number;
  phase?: number;
  order?: number;
}

/** The same numbers on every visit. */
export function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const hidden: Dot = { x: 0.5, y: 0.5, r: 0 };

/** Position along a line that fills the plane without jumps. Points that are close on it are close in the picture. */
function curve(x: number, y: number): number {
  let index = 0;
  for (let s = 512; s > 0; s >>= 1) {
    const rx = x & s ? 1 : 0, ry = y & s ? 1 : 0;
    index += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) {
        x = 1023 - x;
        y = 1023 - y;
      }
      const turned = x;
      x = y;
      y = turned;
    }
  }
  return index;
}

/** Fixes which point goes where: neighbours in one picture stay neighbours in the next. */
function arrange(dots: Dot[]): Dot[] {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const { x, y, r } of dots) {
    if (r <= 0) continue;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const size = Math.max(right - left, bottom - top) || 1;
  // one number for the place on the line and, behind it, for the point, because plain numbers are sorted fastest
  const keys = Float64Array.from(dots, (d, i) => curve(Math.round(clamp((d.x - left) / size) * 1023), Math.round(clamp((d.y - top) / size) * 1023)) * 65536 + i);
  return Array.from(keys.sort(), (key) => dots[key % 65536]);
}

function pack(dots: Dot[]): Formation {
  const place = new Float32Array(COUNT * 4), extra = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const dot = dots[i] ?? hidden, at = i * 4;
    place[at] = dot.x;
    place[at + 1] = dot.y;
    place[at + 2] = dot.z ?? 0;
    place[at + 3] = dot.r;
    extra[at] = dot.shade ?? 0;
    extra[at + 1] = dot.phase ?? -1;
    extra[at + 2] = dot.order ?? 0;
  }
  return { place, extra };
}

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c.getContext("2d", { willReadFrequently: true })!;
}

/** The person: one point in each cell of the cut-out photo. */
export function portrait(photo: CanvasImageSource): Formation {
  const rows = Math.ceil(CELLS * PORTRAIT), c = canvas(CELLS, rows);
  c.drawImage(photo, 0, 0, CELLS, CELLS * PORTRAIT);
  const { data } = c.getImageData(0, 0, CELLS, rows);
  const cells = Array.from({ length: CELLS * rows }, (_, i) => i).filter((i) => data[i * 4 + 3] > 40);
  cells.sort((a, b) => data[b * 4 + 3] - data[a * 4 + 3]);
  const dots = cells.slice(0, COUNT).map((i): Dot => ({ x: ((i % CELLS) + 0.5) / CELLS, y: (Math.floor(i / CELLS) + 0.5) / CELLS, r: 0.5 / CELLS }));
  while (dots.length < COUNT) dots.push(hidden);
  return pack(arrange(dots));
}

/** The letter that is missing in RAV NDU. Its box is as wide as the letter. */
export function letter(): Formation {
  const height = 1 / LETTER_I, columns = Math.floor(Math.sqrt(COUNT * LETTER_I)), rows = Math.floor(COUNT / columns);
  return pack(
    arrange(
      Array.from({ length: COUNT }, (_, i): Dot => {
        const column = i % columns, row = Math.min(rows - 1, Math.floor(i / columns));
        return { x: (column + 0.5) / columns, y: ((row + 0.5) / rows) * height, z: 0.012, r: 0.56 / columns };
      }),
    ),
  );
}

/** Readers of each of the six sources, 45 together. */
export const READERS = [6, 8, 5, 10, 7, 9];
export const KAFKA_HEIGHT = 0.86;

/** First the events stand in six logs, in order. Then every reader takes its own line out of the log. */
export function kafka(): [logs: Formation, readers: Formation] {
  const rand = random(6), each = COUNT / 6, columns = 150, pitch = 1 / columns, rows = each / columns, height = rows * pitch;
  const slot = KAFKA_HEIGHT / 6, unit = KAFKA_HEIGHT / (45 + 5 * 1.3);
  const logs: Dot[] = [], lines: Dot[] = [];
  let top = 0;
  READERS.forEach((readers, group) => {
    const middle = top + (readers * unit) / 2, along = 133, kept = each - readers * along, high = 18, small = 0.0034;
    for (let i = 0; i < each; i++) {
      // written from left to right, column by column
      const column = Math.floor(i / rows), row = i % rows;
      logs.push({ x: (column + 0.5) * pitch, y: slot * group + (slot - height) / 2 + (row + 0.5) * pitch, z: 0.008, r: pitch * (0.2 + 0.26 * rand()), order: clamp(column / columns + (rand() - 0.5) * 0.06) });
      if (i < kept) {
        lines.push({ x: (Math.floor(i / high) + 0.5) * small, y: middle + ((i % high) - (high - 1) / 2) * small, z: 0.008, r: small * 0.47, order: 0 });
        continue;
      }
      const k = i - kept, reader = k % readers, s = Math.floor(k / readers), start = (kept / high) * small + 0.012;
      const from = middle + ((reader + 0.5) / readers - 0.5) * high * small * 0.92, to = top + (reader + 0.5) * unit;
      const lane = (group * 7 + reader * 3) % 10 / 10;
      if (s < 100) {
        const t = (s + 0.5) / 100;
        lines.push({ x: start + (0.975 - start) * t, y: from + (to - from) * smooth(clamp((t - 0.04) / 0.62)), z: 0.008, r: 0.00125, phase: t * 1.6 + lane, order: 0.15 + 0.7 * t });
      } else {
        const n = s - 100, turn = n * 2.39996, reach = 0.0062 * Math.sqrt((n + 0.5) / 33);
        lines.push({ x: 0.986 + Math.cos(turn) * reach, y: to + Math.sin(turn) * reach, z: 0.012, r: 0.0013, order: 0.85 + 0.15 * rand() });
      }
    }
    top += (readers + 1.3) * unit;
  });
  return together(logs, lines);
}

/** Orders the first picture and moves the points of the second along, so that point 7 is the same thing in both. */
function together(first: Dot[], second: Dot[]): [Formation, Formation] {
  const place = new Map(first.map((dot, i) => [dot, second[i]]));
  const sorted = arrange(first);
  return [pack(sorted), pack(sorted.map((dot) => place.get(dot)!))];
}

export const MACHINES_HEIGHT = 0.86;

/** Five machines and three storage clusters, in space. Their middle is the middle of the box. */
export function machines(): Formation {
  const dots: Dot[] = [], ground = 0.15;
  const add = (x: number, y: number, z: number, r: number, shade: number, order: number) => dots.push({ x: 0.5 + x, y: MACHINES_HEIGHT / 2 + y, z, r, shade, order });
  const w = 0.118, h = 0.4, d = 0.1;
  for (let m = 0; m < 5; m++) {
    const x0 = (m - 2) * 0.182 - w / 2, y0 = ground - h, z0 = -0.08, turn = (m + 0.5) / 8;
    const order = (y: number) => clamp(turn + ((ground - y) / h - 0.5) * 0.1);
    // front, side and top as grids; the front has eight drives with a gap between them
    const faces: [number, number, (a: number, b: number) => [number, number, number]][] = [
      [26, 40, (a, b) => [x0 + a * w, y0 + b * h, z0 + d]],
      [12, 34, (a, b) => [x0 + w, y0 + b * h, z0 + a * d]],
      [22, 16, (a, b) => [x0 + a * w, y0, z0 + b * d]],
    ];
    faces.forEach(([nx, ny, at], face) => {
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1, gap = face === 0 && !edge && j % 5 === 0;
          const [x, y, z] = at(i / (nx - 1), j / (ny - 1));
          add(x, y, z, gap ? 0 : edge ? 0.0021 : face === 0 ? 0.0017 : 0.0012, face === 1 ? 0.25 : 0, order(y));
        }
      }
    });
  }
  for (let c = 0; c < 3; c++) {
    const cx = (c - 1) * 0.3 + 0.015, cz = 0.28, radius = 0.1, high = 0.075, order = (5.5 + c) / 8;
    for (let i = 0; i < 1800; i++) {
      if (i < 1120) {
        const ring = i % 4, a = (Math.floor(i / 4) / 280) * Math.PI * 2, front = Math.sin(a) > -0.08 || ring === 0;
        add(cx + Math.cos(a) * radius, ground - high + (high * ring) / 3, cz + Math.sin(a) * radius, front ? 0.0019 : 0, 0, order);
      } else {
        const n = i - 1120, a = n * 2.39996, reach = radius * 0.95 * Math.sqrt((n + 0.5) / 680);
        add(cx + Math.cos(a) * reach, ground - high, cz + Math.sin(a) * reach, 0.0013, 0.1, order);
      }
    }
  }
  return pack(arrange(dots));
}

/** The four hours: in one row, or in two rows of two where there is little room. */
export const HOURS = {
  wide: { gap: 0.025, perRow: 4, height: 0.41, heap: { half: 0.4, high: 0.105 } },
  narrow: { gap: 0.03, perRow: 2, height: 1.29, heap: { half: 0.47, high: 0.22 } },
};

/** One point is one second. A column is a minute, a square an hour. Then the time that was saved falls to the ground. */
export function hours(shape: keyof typeof HOURS): [all: Formation, left: Formation] {
  const { gap, perRow, height, heap } = HOURS[shape], rand = random(45);
  const square = (1 - gap * (perRow - 1)) / perRow, pitch = square / 60;
  const all: Dot[] = [], falling: number[] = [];
  for (let second = 0; second < COUNT; second++) {
    const hour = Math.floor(second / 3600), minute = Math.floor(second / 60) % 60;
    all.push({
      x: (hour % perRow) * (square + gap) + (minute + 0.5) * pitch,
      y: Math.floor(hour / perRow) * (square + gap) + ((second % 60) + 0.5) * pitch,
      z: 0.006,
      r: pitch * 0.37,
      order: second / COUNT,
    });
    if (second >= 2700) falling.push(second);
  }
  const left = all.map((dot) => ({ ...dot, order: 0 }));
  // a heap: the points keep their order from left to right, so that they fall almost straight down
  const heaped = falling.map(() => {
    for (;;) {
      const x = rand() * 2 - 1, y = rand();
      if (y < (1 - x * x) ** 1.2) return { x: 0.5 + x * heap.half, y: height - 0.004 - y * heap.high };
    }
  });
  heaped.sort((a, b) => a.x - b.x);
  falling.sort((a, b) => all[a].x - all[b].x);
  falling.forEach((second, i) => {
    left[second] = { ...heaped[i], z: 0.004 + rand() * 0.01, r: pitch * 0.3, shade: 0.38 + rand() * 0.2, order: clamp(1 - (second - 2700) / 11700 + (rand() - 0.5) * 0.12) };
  });
  return together(all, left);
}

export const PAGE_HEIGHT = 141 / 100;

/** A printed page, 100 by 141 points. The darker the page, the larger the point. */
export function page(photo: CanvasImageSource, font: string): Formation {
  const c = canvas(400, 564);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 400, 564);
  c.fillStyle = "#000";
  c.font = `850 128px ${font}`;
  if ("fontStretch" in c) c.fontStretch = "semi-condensed";
  c.textBaseline = "alphabetic";
  c.fillText("Hello,", 34, 138);
  const lines = [332, 318, 326, 176];
  lines.forEach((width, i) => c.fillRect(36, 172 + i * 22, width, 8));
  // the picture on the page is the photo itself, as grey values
  c.save();
  c.beginPath();
  c.rect(36, 282, 150, 218);
  c.clip();
  c.fillStyle = "#d6d6d6";
  c.fillRect(36, 282, 150, 218);
  c.drawImage(photo, -48, 284, 330, 330 * PORTRAIT);
  c.restore();
  [150, 162, 158, 146, 160, 150, 164, 152, 140, 84].forEach((width, i) => c.fillRect(206, 286 + i * 22, width, 8));
  c.fillRect(36, 520, 60, 6);
  const { data } = c.getImageData(0, 0, 400, 564);
  const dots: Dot[] = [];
  for (let row = 0; row < 141; row++) {
    for (let column = 0; column < 100; column++) {
      let sum = 0;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const at = ((row * 4 + y) * 400 + column * 4 + x) * 4;
          sum += 0.3 * data[at] + 0.59 * data[at + 1] + 0.11 * data[at + 2];
        }
      }
      const inPicture = column >= 9 && column < 46 && row >= 71 && row < 125;
      const dark = clamp(1 - (sum / 16 / 255) * (inPicture ? 1.45 : 1)), edge = row === 0 || row === 140 || column === 0 || column === 99;
      dots.push({ x: (column + 0.5) / 100, y: (row + 0.5) / 100, z: 0.01, r: edge ? 0.0024 : dark < 0.03 ? 0.0007 : 0.0052 * Math.sqrt(dark), order: clamp(row / 141 + (column / 100) * 0.03) });
    }
  }
  while (dots.length < COUNT) dots.push(hidden);
  return pack(arrange(dots));
}
