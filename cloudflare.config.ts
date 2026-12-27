import { defineConfig } from "cf/config";
import { me } from "./src/config/me.ts";

// Cloudflare serves the static pages. There is no code of our own on the server.
export default defineConfig({
  worker: {
    name: "ravindu-portfolio",
    compatibilityDate: "2026-12-15",
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
    domains: [new URL(me.url).hostname],
    workersDev: true,
  },
});
