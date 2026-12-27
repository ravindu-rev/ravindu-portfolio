import { createHash } from "node:crypto";

/** A short mark of what the CV page says. The PDF carries it, so that a PDF with an older text is noticed. */
export const mark = (html) => {
  const words = html.slice(html.indexOf("<main"), html.indexOf("</main>")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  return createHash("sha256").update(words).digest("hex").slice(0, 16);
};
