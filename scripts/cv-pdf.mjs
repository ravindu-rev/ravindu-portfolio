// Prints the page /cv as public/ravindu-wijegunawardhana-cv.pdf. Run it after every change to the CV:
//   pnpm build && pnpm cv && pnpm build
// It needs Google Chrome. If Chrome is not in one of the usual places, set CHROME to its path.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { me } from "../src/config/me.ts";
import { mark } from "./cv-mark.mjs";

const root = "dist", out = resolve("public/ravindu-wijegunawardhana-cv.pdf");
const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome not found. Set CHROME to its path.");
if (!existsSync(join(root, "cv.html"))) throw new Error("Run pnpm build first.");

const types = { ".html": "text/html", ".woff2": "font/woff2", ".js": "text/javascript" };
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost"), file = join(root, pathname === "/cv" ? "cv.html" : pathname);
  if (!existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  // Links in the PDF have to lead to the website, not to this little server.
  if (pathname === "/cv") response.end(readFileSync(file, "utf8").replace(/(<a\b[^>]*?\shref=")(?=\/)/g, `$1${me.url}`));
  else response.end(readFileSync(file));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const profile = mkdtempSync(join(tmpdir(), "cv-"));
try {
  await promisify(execFile)(chrome, ["--headless=new", "--disable-gpu", `--user-data-dir=${profile}`, "--no-pdf-header-footer", "--virtual-time-budget=4000", `--print-to-pdf=${out}`, `http://127.0.0.1:${server.address().port}/cv`]);
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

// Chrome writes its own name into the file. The author says more. The length has to stay the same, because a PDF lists the
// position of everything in it.
const pdf = readFileSync(out, "latin1").replace(/\/Creator \((?:[^()\\]|\\.)*\)/, (all) => `/Author (${me.name})\n/Text (${mark(readFileSync(join(root, "cv.html"), "utf8"))})`.padEnd(all.length));
writeFileSync(out, pdf, "latin1");
const pages = (pdf.match(/\/Type\s*\/Page\b/g) ?? []).length;
if (/127\.0\.0\.1|localhost|Headless/.test(pdf)) throw new Error("The PDF still mentions this computer.");
console.log(`${out}: ${pages} pages, ${Math.round(statSync(out).size / 1024)} KB`);
if (pages !== 2) {
  console.error("The CV should have two pages.");
  process.exit(1);
}
