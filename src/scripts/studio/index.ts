import { connect } from "../lights";

/**
 * Starts the live studio behind the home page. Until then, and for everybody who asked for less motion or whose
 * browser cannot do it, the page is complete without it: the same photo, the same letters, still pictures.
 */
const root = document.documentElement;
const canvas = document.querySelector<HTMLCanvasElement>("[data-studio-canvas]")!;
const photo = document.querySelector<HTMLImageElement>('[data-stage="portrait"] img')!;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const off = () => {
  root.dataset.studio = "off";
};

/** Resolves when the graphics driver is awake, or after two seconds. Where helpers are not allowed, the studio starts without one. */
const awake = () =>
  new Promise<void>((done) => {
    setTimeout(done, 2000);
    try {
      const helper = new Worker(new URL("./warm.ts", import.meta.url), { type: "module" });
      helper.onmessage = helper.onerror = () => {
        helper.terminate();
        done();
      };
    } catch {
      done();
    }
  });

async function start() {
  if (calm.matches || !("WebGL2RenderingContext" in window)) return off();
  await photo.decode();
  const load = async (address: string) => {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    return picture;
  };
  const [{ openStage }, person, relief] = await Promise.all([import("./stage"), load(photo.currentSrc), load(canvas.dataset.relief!), awake(), document.fonts.ready]);
  const stage = await openStage(canvas, person, relief, off);
  if (!stage || root.dataset.studio === "off") return off();
  connect(stage.light);
  root.dataset.studio = "live";
}

calm.addEventListener("change", () => location.reload());
if (document.readyState === "complete") start().catch(off);
else addEventListener("load", () => start().catch(off), { once: true });

