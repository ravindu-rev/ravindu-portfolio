// Reads the built site and fails on what a visitor or a search engine would trip over.
// node scripts/check.mjs              pages, titles, links between pages, sitemap, leftover placeholders
// node scripts/check.mjs --external   also asks every other website we link to whether the page is there
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { mark } from "./cv-mark.mjs";
import { note, secret } from "./secrecy.mjs";

const root = "dist";
const site = "https://ravindu.revington.co";
const problems = [];
const report = (where, what) => problems.push(`${where}: ${what}`);

const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name.endsWith(".html"))
  .map((f) => relative(root, join(f.parentPath, f.name)).replaceAll("\\", "/"));
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };
const decode = (text) => text.replace(/&(#?\w+);/g, (all, name) => entities[name] ?? all);
const attributes = (html, name) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, "g"))].map((m) => decode(m[1]));

const pages = new Map();
for (const file of files) {
  const html = readFileSync(join(root, file), "utf8");
  const path = `/${file}`.replace(/\.html$/, "").replace(/\/index$/, "") || "/";
  const meta = (name) => decode(html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1] ?? "");
  pages.set(path, {
    html,
    ids: new Set(attributes(html, "id")),
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    description: meta("description"),
    picture: meta("og:image"),
    canonical: html.match(/<link rel="canonical" href="([^"]*)"/)?.[1],
    hidden: meta("robots").includes("noindex"),
    text: decode(html.replace(/<(script|style)\b.*?<\/\1>/gs, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " "),
  });
}

const seen = { title: new Map(), description: new Map() };
const outside = new Map();
for (const [path, page] of pages) {
  const { html, title, description, canonical, hidden, text, picture } = page;
  if (!title || title.length > 65) report(path, `title has ${title.length} characters: ${title}`);
  if (description.length < 70 || description.length > 165) report(path, `description has ${description.length} characters`);
  for (const key of ["title", "description"]) {
    if (seen[key].has(page[key])) report(path, `same ${key} as ${seen[key].get(page[key])}`);
    seen[key].set(page[key], path);
  }
  if (!hidden && canonical !== site + path) report(path, `canonical is ${canonical}`);
  if (!existsSync(join(root, new URL(picture).pathname))) report(path, `share image missing: ${picture}`);
  const headings = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  if (headings.filter((h) => h === 1).length !== 1) report(path, "needs exactly one h1");
  headings.forEach((h, i) => i && h > headings[i - 1] + 1 && report(path, `heading level jumps from h${headings[i - 1]} to h${h}`));
  for (const [tag] of html.matchAll(/<img\b(?:[^>"]|"[^"]*")*>/g)) if (!/\salt(=|\s|>)/.test(tag)) report(path, `picture without alt: ${tag.slice(0, 90)}`);
  const leftover = text.match(/\bCOPY\b|lorem ipsum|\bTODO\b|\bTBD\b|\{\{|\[[A-Z]+(?: [A-Z]+)+\]|undefined|\[object/);
  if (leftover) report(path, `leftover text: ${text.slice(Math.max(0, leftover.index - 40), leftover.index + 40)}`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);

  const targets = [...attributes(html, "href"), ...attributes(html, "src"), ...attributes(html, "srcset").flatMap((s) => s.split(",").map((x) => x.trim().split(" ")[0]))];
  for (const target of new Set(targets)) {
    if (/^(mailto|data):/.test(target)) continue;
    const url = new URL(target, site + path);
    if (url.origin !== site) {
      outside.set(url.href, path);
      continue;
    }
    const to = decodeURI(url.pathname);
    const linked = pages.get(to);
    if (!linked && !(existsSync(join(root, to)) && statSync(join(root, to)).isFile())) report(path, `broken link: ${target}`);
    if (linked && url.hash && !linked.ids.has(decodeURIComponent(url.hash.slice(1)))) report(path, `no such place on the page: ${target}`);
  }
}

// This looks at the whole page, also at what a visitor does not see. Drawings are full of digits, so they are left out.
for (const [path, { html }] of pages) {
  const found = secret(html.replace(/<(style|script|svg)\b.*?<\/\1>/gs, (all) => (all.includes("ld+json") ? all : " ")));
  if (found) report(path, `contains ${found}`);
}

const pdf = readdirSync(root).find((name) => name.endsWith("-cv.pdf"));
if (!pdf) report("/cv", "the PDF is missing, run pnpm cv");
else if (!readFileSync(join(root, pdf), "latin1").includes(`/Text (${mark(pages.get("/cv").html)})`)) report("/cv", "the PDF has an older text than the page, run pnpm cv");

const listed = new Set([...readFileSync(join(root, "sitemap-0.xml"), "utf8").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
for (const [path, page] of pages) if (listed.has(path) === page.hidden) report("sitemap", page.hidden ? `should not list ${path}` : `misses ${path}`);
for (const path of listed) if (!pages.has(path)) report("sitemap", `lists ${path}, which does not exist`);

// Some websites refuse programs and answer only a browser. That says nothing about the page.
const shy = [202, 401, 403, 429, 999];
const byHand = [];
if (process.argv.includes("--external")) {
  await Promise.all(
    [...outside].map(async ([url, path]) => {
      const answer = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (link check)" }, signal: AbortSignal.timeout(20_000) }).catch((e) => ({ status: e.message }));
      if (shy.includes(answer.status)) byHand.push(url);
      else if (answer.status !== 200) report(path, `${url} answers ${answer.status}`);
    }),
  );
}

console.log(`${pages.size} pages, ${outside.size} links to other sites, ${problems.length} problems${note}`);
for (const problem of problems) console.log(`- ${problem}`);
if (byHand.length) console.log(`Open these in a browser, they do not answer programs:\n  ${byHand.join("\n  ")}`);
process.exit(problems.length ? 1 : 0);
