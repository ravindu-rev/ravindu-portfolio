import { readFile } from "node:fs/promises";
import satori from "satori";
import sharp, { type Sharp } from "sharp";
import letters from "@/assets/letters.json";
import { me } from "@/config/me";

const WIDTH = 1200, HEIGHT = 630;
const [font, portrait] = await Promise.all([readFile("src/assets/fonts/anybody-share.woff"), readFile("src/assets/portrait.webp")]);

const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

/** The studio wall under a lamp of this colour. */
function wall(width: number, height: number, light = "#ffffff", inside = ""): Buffer {
  const stops = [["#e3e5e3", 0.34, 0], ["#d0d5d3", 0.24, 45], ["#aeb4b2", 0.14, 100]] as const;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><radialGradient id="l" cx=".6" cy=".2" r=".95">${stops.map(([c, t, at]) => `<stop offset="${at}%" stop-color="${mix(c, light, t)}"/>`).join("")}</radialGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#l)"/>${inside}</svg>`);
}

/** The person, and the shadow on the wall behind. Both are cut off at the edges of the picture. */
async function person(width: number, height: number, tall: number, left: number, top: number) {
  const wide = Math.round((tall * 1150) / 1993), figure = await sharp(portrait).resize(wide, Math.round(tall)).png().toBuffer();
  const place = async (input: Buffer, x: number, y: number) => {
    const cut = { left: Math.max(0, -x), top: Math.max(0, -y) }, size = (await sharp(input).metadata()) as { width: number; height: number };
    const part = { ...cut, width: Math.min(size.width - cut.left, width - Math.max(0, x)), height: Math.min(size.height - cut.top, height - Math.max(0, y)) };
    return { input: await sharp(input).extract(part).png().toBuffer(), left: Math.max(0, x), top: Math.max(0, y) };
  };
  const pad = Math.round(tall * 0.12), around = { top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } };
  const larger = await sharp(figure).extend(around).png().toBuffer();
  const alpha = await sharp(larger).extractChannel(3).blur(tall * 0.026).raw().toBuffer({ resolveWithObject: true });
  alpha.data.forEach((v, i) => (alpha.data[i] = v * 0.4));
  const raw = { width: alpha.info.width, height: alpha.info.height, channels: 1 as const };
  const shade = await sharp({ create: { ...raw, channels: 3, background: "#141515" } }).joinChannel(alpha.data, { raw }).png().toBuffer();
  return [await place(shade, Math.round(left - pad - tall * 0.055), Math.round(top - pad + tall * 0.02)), await place(figure, Math.round(left), Math.round(top))];
}

const text = async (value: string, size: number, width: number, color = "#141515") =>
  Buffer.from(await satori({ type: "div", props: { style: { display: "flex", width: "100%", fontSize: size, lineHeight: 0.94, color, textWrap: "balance" }, children: value } } as never, { width, height: 420, fonts: [{ name: "Anybody", data: font, weight: 900 }] }));

const png = async (picture: Sharp) => new Uint8Array(await picture.png({ quality: 90, palette: true, dither: 0.9 }).toBuffer());

/** The picture that messengers and social networks show for a link to the start page: the hero. */
export async function homePicture() {
  const tall = 800, top = 74, air = tall * 0.105, cap = (WIDTH / 2 - air - 36) / 1.978, at = top + tall * 0.121 - cap / 2, k = cap / letters.cap;
  const group = (d: string, x: number) => `<path fill="#141515" transform="translate(${x} ${at}) scale(${k})" d="${d}"/>`;
  const inside = group(letters.left.d, WIDTH / 2 - air - letters.left.width * k) + group(letters.right.d, WIDTH / 2 + air);
  return png(
    sharp(wall(WIDTH, HEIGHT, undefined, inside)).composite([
      ...(await person(WIDTH, HEIGHT, tall, WIDTH / 2 - ((tall * 1150) / 1993) * 0.4565, top)),
      { input: await text(me.role, 46, 330), left: 38, top: HEIGHT - 128 },
      { input: await text(new URL(me.url).host, 30, 330), left: WIDTH - 306, top: HEIGHT - 66 },
    ]),
  );
}

/** For every other page: its title, and the person in the light of the page. */
export async function pagePicture(title: string, light?: string) {
  const size = title.length > 36 ? 82 : title.length > 22 ? 98 : 124;
  return png(
    sharp(wall(WIDTH, HEIGHT, light)).composite([
      ...(await person(WIDTH, HEIGHT, 880, 700, 44)),
      { input: await text(title, size, 640), left: 56, top: 58 },
      { input: await text(me.name, 34, 640), left: 56, top: HEIGHT - 80 },
    ]),
  );
}

/** A plain portrait for search engines. */
export async function portraitPicture() {
  const width = 1000, height = 1250;
  const picture = await sharp(wall(width, height)).composite(await person(width, height, 1500, 1000 / 2 - ((1500 * 1150) / 1993) * 0.49, 110)).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Uint8Array(picture);
}
