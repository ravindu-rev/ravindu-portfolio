import { defineConfig } from "cf/config";

// Cloudflare serves the static pages. There is no code of our own on the server.
export default defineConfig({
  worker: {
    name: "ravindu-portfolio",
    compatibilityDate: "2026-12-15",
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
    workersDev: true,
  },
});
