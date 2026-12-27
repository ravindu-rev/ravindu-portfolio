// Runs before every push, because this repository is public: nothing private, no original photo, no other CV.
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { note, secret } from "./secrecy.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const problems = [];
const files = git("ls-files", "-z", "--cached", "--others", "--exclude-standard").split("\0").filter((file) => file && statSync(file, { throwIfNoEntry: false })?.isFile());
for (const file of files) {
  if (statSync(file).size > 1_000_000) problems.push(`${file} is larger than 1 MB`);
  if (/\.(pdf|jpe?g|tiff?|dng|nef|arw|heic)$/i.test(file) && file !== "public/ravindu-wijegunawardhana-cv.pdf") problems.push(`${file} does not belong here`);
  if (/\.(woff2?|webp|avif|png|ico|pdf)$/.test(file) || file === "pnpm-lock.yaml") continue;
  const found = secret(readFileSync(file, "utf8"));
  if (found) problems.push(`${file} contains ${found}`);
}
// Older commits are public too, also what a later commit has removed.
const history = git("log", "-p", "--no-color", "--format=%B", "--branches", "--not", "--remotes", "--", ".", ":!pnpm-lock.yaml");
const found = secret(history);
if (found) problems.push(`the commits that are not pushed yet contain ${found}`);

for (const problem of problems) console.error(`- ${problem}`);
console.log(`${files.length} files, ${problems.length} problems${note}`);
process.exit(problems.length ? 1 : 0);
