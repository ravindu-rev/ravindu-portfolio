/**
 * Every product has a light of its own. Pointing at its name lights the wall of the page in that colour,
 * and the colour card on the home page keeps the light on.
 */
let kept: string | null = null;
let shown: string | null = null;
const lamps: ((hex: string | null) => void)[] = [];

function shine(hex: string | null) {
  shown = hex;
  const { style } = document.documentElement;
  if (hex) style.setProperty("--lamp", hex);
  else style.removeProperty("--lamp");
  for (const lamp of lamps) lamp(hex);
}

/** The live studio joins here and gets every change. */
export function connect(lamp: (hex: string | null) => void) {
  lamps.push(lamp);
  lamp(shown);
}

for (const source of document.querySelectorAll<HTMLElement>("[data-light]")) {
  const hex = source.dataset.light!;
  source.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && shine(hex));
  source.addEventListener("pointerleave", () => shine(kept));
  source.addEventListener("focus", () => source.matches(":focus-visible") && shine(hex));
  source.addEventListener("blur", () => shine(kept));
}

const card = document.querySelector<HTMLElement>("[data-card]");
const patches = [...(card?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
const notes = [...(card?.querySelectorAll<HTMLElement>("[data-note]") ?? [])];
patches.forEach((patch, i) =>
  patch.addEventListener("click", () => {
    const on = patch.getAttribute("aria-pressed") !== "true";
    patches.forEach((p) => p.setAttribute("aria-pressed", String(on && p === patch)));
    notes.forEach((note) => (note.hidden = Number(note.dataset.note) !== (on ? i : -1)));
    kept = on ? patch.dataset.light! : null;
    shine(kept);
  }),
);
