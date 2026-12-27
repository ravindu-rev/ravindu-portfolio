import letters from "@/assets/letters.json";
import * as formations from "./formations";
import { openRenderer, type Box, type Vector } from "./renderer";

/**
 * The pictures in the order of the page. The points are always on the way between two neighbours,
 * and how far they have come depends on how far the page is scrolled.
 */
const PICTURES = ["portrait", "letter", "logs", "readers", "machines", "hours", "saved", "page", "portrait"] as const;
type Picture = (typeof PICTURES)[number];
/** Places in the point texture. The portrait stands at both ends of the page and is stored once. */
const STORED: Picture[] = ["portrait", "letter", "logs", "readers", "machines", "hours", "saved", "page"];

/** The studio lamp of the photo, in heights of the portrait from its top left corner. */
const REST: Vector = [0.395, 0.079, 0.885];
const WHITE: Vector = [1, 1, 1];
/** A lamp in the hand of the visitor is closer to the wall than the studio lamp. */
const CLOSE = 0.6;
const AWAY = 0.2;
const MOST_PIXELS = 4.4e6;
/** Milliseconds from one frame to the next that still look smooth. */
const SMOOTH = 25;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** The light of a lamp with a colour film in front of it: strong enough to tint the wall, pale enough to read on. */
function film(hex: string | null): Vector {
  if (!hex) return WHITE;
  const linear = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  const most = Math.max(...linear), pale = linear.map((v) => mix(1, v / most, 0.82));
  const strength = (0.72 / (0.2126 * pale[0] + 0.7152 * pale[1] + 0.0722 * pale[2])) ** 0.6;
  return pale.map((v) => v * strength) as Vector;
}

function painted(path: string, units: number, width: number, height: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.setTransform(c.width / units, 0, 0, c.height / letters.cap, 0, 0);
  g.fill(new Path2D(path));
  return c;
}

export interface Stage {
  light(hex: string | null): void;
}

export async function openStage(canvas: HTMLCanvasElement, photo: HTMLImageElement, relief: HTMLImageElement, onLost: () => void): Promise<Stage | null> {
  const root = document.documentElement;
  const find = (name: string) => document.querySelector<HTMLElement>(`[data-stage="${name}"]`)!;
  const hero = document.querySelector<HTMLElement>("[data-hero]")!;
  const places = { portrait: find("portrait"), left: find("left"), right: find("right"), kafka: find("kafka"), machines: find("machines"), hours: find("hours"), page: find("page"), contact: find("contact") };

  const renderer = await openRenderer(canvas, photo, relief, STORED.length, onLost);
  if (!renderer) return null;
  const pause = () => new Promise((r) => setTimeout(r));
  const store = (picture: Picture, formation: formations.Formation) => renderer.formation(STORED.indexOf(picture), formation);

  await pause();
  store("portrait", formations.portrait(photo));
  await pause();
  store("letter", formations.letter());
  await pause();
  const [logs, readers] = formations.kafka();
  store("logs", logs);
  store("readers", readers);
  await pause();
  store("machines", formations.machines());
  await pause();
  const family = getComputedStyle(root).getPropertyValue("--font-anybody") || "sans-serif";
  store("page", formations.page(photo, family));
  await pause();
  let shape: keyof typeof formations.HOURS | undefined;
  const hoursFit = () => {
    const wide = places.hours.clientWidth > 640 ? "wide" : "narrow";
    if (wide === shape) return;
    const [all, saved] = formations.hours((shape = wide));
    store("hours", all);
    store("saved", saved);
  };
  hoursFit();
  await pause();

  // ---- where things are
  let width = 1, height = 1, density = 1, tall = 1, quality = 1;
  /** Pairs of a scroll position and the picture that is complete there. */
  let cues: [scroll: number, picture: number][] = [];

  const box = (element: Element): Box => element.getBoundingClientRect();
  const measure = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = quality * Math.min(2, devicePixelRatio || 1, Math.sqrt(MOST_PIXELS / (w * h)));
    if (w !== width || h !== height || d !== density) renderer.resize((width = w), (height = h), (density = d));
    tall = box(places.portrait).height;
    const size = box(places.left), other = box(places.right);
    renderer.letters(painted(letters.left.d, letters.left.width, size.width * d, size.height * d), painted(letters.right.d, letters.right.width, other.width * d, other.height * d));
    hoursFit();

    // ---- which scroll position belongs to which picture
    const view = innerHeight, end = root.scrollHeight - view;
    const story = (element: HTMLElement): [start: number, there: number, done: number] => {
      const sticky = element.closest<HTMLElement>("[data-sticky]"), section = element.closest<HTMLElement>("section")!;
      const travel = sticky ? section.offsetHeight - sticky.offsetHeight : 0;
      const top = box(section).top + scrollY;
      if (travel > view * 0.2) return [top - view * 0.75, top - view * 0.08, top + travel * 0.8];
      const b = box(element), middle = b.top + scrollY + b.height / 2;
      return [middle - view * 1.02, middle - view * 0.56, middle - view * 0.24];
    };
    const kafka = story(places.kafka), machines = story(places.machines), hours = story(places.hours), page = story(places.page);
    const travel = hero.offsetHeight - hero.firstElementChild!.clientHeight;
    const contact = Math.min(end, places.contact.getBoundingClientRect().bottom + scrollY - view * 0.98);
    cues = [
      [view * 0.03, 0],
      [Math.max(travel * 0.86, view * 0.25), 1],
      [kafka[0], 1],
      [kafka[1], 2],
      [mix(kafka[1], kafka[2], 0.18), 2],
      [kafka[2], 3],
      [machines[0], 3],
      [machines[1], 4],
      [hours[0], 4],
      [hours[1], 5],
      [mix(hours[1], hours[2], 0.25), 5],
      [hours[2], 6],
      [page[0], 6],
      [page[1], 7],
      [contact - view * 0.7, 7],
      [contact - 2, 8],
    ];
    // on short pages two stories can overlap: the later one waits
    for (let i = 1; i < cues.length; i++) cues[i][0] = Math.max(cues[i][0], cues[i - 1][0] + 1);
  };
  const wanted = (at: number): number => {
    if (at <= cues[0][0]) return cues[0][1];
    for (let i = 1; i < cues.length; i++) {
      const [to, b] = cues[i], [from, a] = cues[i - 1];
      if (at <= to) return mix(a, b, (at - from) / (to - from));
    }
    return cues[cues.length - 1][1];
  };

  // ---- what moves
  let picture = 0, flow = 0, alive = 0, last = 0, frame = 0, opened = 0;
  let hand: [number, number] | null = null, held = 0;
  const lamp: Vector = [0, 0, 1], light: Vector = [...WHITE];
  let film0 = WHITE;

  const word = (closed: number): { letters: [Box, Box]; middle: Box } => {
    const l = box(places.left), r = box(places.right), cap = l.height / letters.cap;
    const middle = (l.left + l.width + r.left) / 2, half = (letters.middle.width / 2) * cap, gap = letters.gap * cap;
    const left = mix(l.left, middle - half - gap - l.width, closed), right = mix(r.left, middle + half + gap, closed);
    return {
      letters: [
        { left, top: l.top, width: l.width, height: l.height },
        { left: right, top: r.top, width: r.width, height: r.height },
      ],
      middle: { left: middle - half, top: l.top, width: half * 2, height: l.height },
    };
  };

  // A slow graphics card gets fewer pixels. If that does not help, something else is slow, and it gets them back.
  let times: number[] = [], sum = 0, before = 0, settled = false;
  const watch = (time: number) => {
    if (settled) return;
    times.push(time);
    sum += time;
    if (times.length < 8 || (times.length < 30 && sum < 900)) return;
    const usual = times.sort((a, b) => a - b)[times.length >> 1];
    times = [];
    sum = 0;
    if (before && usual > before * 0.88) {
      quality /= 0.7;
      settled = true;
    } else if (usual > SMOOTH && quality > 0.5) {
      quality *= 0.7;
      before = usual;
    } else {
      before = 0;
      return;
    }
    again();
  };

  const tick = (now: number) => {
    frame = 0;
    if (last && now - last < 400) watch(now - last);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    let busy = false;

    const aim = wanted(scrollY), way = aim - picture;
    if (Math.abs(way) > 1.7) picture = aim - Math.sign(way) * 0.95; // a jump to another part of the page
    if (Math.abs(aim - picture) > 0.0004) {
      picture += (aim - picture) * (1 - Math.exp(-dt * 8));
      busy = true;
    } else picture = aim;
    const from = Math.min(PICTURES.length - 2, Math.floor(picture)), step = picture - from;

    const { letters: painted, middle } = word(ease(clamp((picture - 0.25) / 0.75)));
    const stand = (index: number): Box =>
      index === 0 ? box(places.portrait) : index === 1 ? middle : index === PICTURES.length - 1 ? box(places.contact) : box(places[({ logs: "kafka", readers: "kafka", saved: "hours" } as Record<string, keyof typeof places>)[PICTURES[index]] ?? (PICTURES[index] as keyof typeof places)]);
    const boxes: [Box, Box] = [stand(from), stand(from + 1)];

    // the lamp: in the visitor's hand, or back on its stand
    const model = from === PICTURES.length - 2 && step > 0.3 ? boxes[1] : from === 0 ? boxes[0] : { left: width * 0.42, top: height * 0.12, height: tall, width: 0 };
    const rest: Vector = [model.left + REST[0] * model.height, model.top + REST[1] * model.height, REST[2] * tall];
    if (opened) {
      // once, at the beginning, the lamp swings to the side and back, so that everybody sees that it can move
      const t = clamp((now - opened) / 2600);
      if (t < 1 && !hand) {
        const swing = Math.sin(Math.PI * ease(t)) * (1 - t * 0.2);
        rest[0] -= swing * Math.min(width * 0.36, tall * 0.5);
        rest[2] = mix(rest[2], CLOSE * tall, swing);
        busy = true;
      } else opened = 0;
    }
    const goal: Vector = hand ? [hand[0], hand[1], CLOSE * tall] : rest;
    const quick = 1 - Math.exp(-dt * (hand ? 11 : opened ? 30 : 4.5));
    let away = 0;
    for (let i = 0; i < 3; i++) {
      const d = goal[i] - lamp[i];
      away += Math.abs(d);
      lamp[i] += d * quick;
    }
    if (away > 0.4) busy = true;
    else goal.forEach((v, i) => (lamp[i] = v));
    if (hand && held && now > held) {
      hand = null;
      held = 0;
      busy = true;
    } else if (held) busy = true;

    let change = 0;
    for (let i = 0; i < 3; i++) {
      const d = film0[i] - light[i];
      change += Math.abs(d);
      light[i] += d * (1 - Math.exp(-dt * 7));
    }
    if (change > 0.002) busy = true;

    // events run along the lines to the readers, and rest a few seconds after the visitor does
    if (picture > 2.2 && picture < 3.5) {
      const force = clamp((alive - now) / 1200);
      flow += dt * 0.34 * force;
      busy ||= force > 0;
    }

    const contact = from === PICTURES.length - 2;
    const shown = painted[0].top + painted[0].height > -20;
    renderer.paint({
      lamp,
      light,
      scroll: scrollY,
      person: from === 0 ? boxes[0] : contact ? boxes[1] : undefined,
      away: AWAY * tall,
      letters: shown ? painted : undefined,
      from: from === 0 ? 0 : from,
      to: contact ? 0 : from + 1,
      step,
      boxes,
      turns: [from, from + 1].map((i): [number, number] => (PICTURES[i] === "machines" ? [-0.42 + clamp((lamp[0] / width - 0.5) * 0.5, -0.25, 0.25), 0.36] : [0, 0])) as [[number, number], [number, number]],
      flow,
      faint: from === 0 ? 0 : width < 896 ? 0.72 : 0.35,
    });
    if (busy) wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const stir = () => {
    alive = performance.now() + 4200;
    wake();
  };

  // ---- the visitor
  addEventListener("scroll", stir, { passive: true });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    hand = [e.clientX, e.clientY];
    held = 0;
    stir();
  }, { passive: true });
  root.addEventListener("pointerleave", () => {
    hand = null;
    wake();
  });
  // a finger moves the lamp while the page scrolls under it, and for a moment the light stays where it was
  const finger = (e: TouchEvent) => {
    hand = [e.touches[0].clientX, e.touches[0].clientY];
    held = 0;
    stir();
  };
  addEventListener("touchstart", finger, { passive: true });
  addEventListener("touchmove", finger, { passive: true });
  for (const type of ["touchend", "touchcancel"] as const) addEventListener(type, () => (held = performance.now() + 900), { passive: true });

  let waiting = 0;
  const again = () => {
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => {
      measure();
      wake();
    });
  };
  const observer = new ResizeObserver(again);
  observer.observe(canvas);
  observer.observe(document.body);

  measure();
  picture = wanted(scrollY);
  const first = box(places.portrait);
  lamp.splice(0, 3, first.left + REST[0] * first.height, first.top + REST[1] * first.height, REST[2] * first.height);
  if (picture < 0.05) opened = performance.now() + 700;
  tick(performance.now());

  return {
    light(hex) {
      film0 = film(hex);
      wake();
    },
  };
}
