// What must never be public: phone numbers, and the words in .git/info/private-words, one per line.
// Git cannot commit a file from there, so the list only exists on Ravindu's computer.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const list = execFileSync("git", ["rev-parse", "--git-path", "info/private-words"], { encoding: "utf8" }).trim();
export const words = existsSync(list) ? readFileSync(list, "utf8").split(/\r?\n/).filter(Boolean) : [];
export const note = words.length ? "" : " (no list of private words on this computer, so only phone numbers were looked for)";

const phone = /(?:\+|\b00)94[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}|(?<![\w./-])0\d{2}[\s-]?\d{3}[\s-]?\d{4}(?![\w./-])/;
export const secret = (text) => {
  // A number is found however it is written: 12 345 67, 12-345-67 or 1234567.
  const low = text.toLowerCase(), digits = low.replace(/(?<=\d)[\s().-]{1,3}(?=\d)/g, "");
  if (phone.test(text)) return "something like a phone number";
  return words.some((word) => (/^\d+$/.test(word) ? digits : low).includes(word.toLowerCase())) ? "a private word" : "";
};
