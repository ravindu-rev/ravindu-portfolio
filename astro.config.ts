import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";
import { me } from "./src/config/me.ts";

const sans = ["Segoe UI", "Helvetica Neue", "Arial", "sans-serif"];

export default defineConfig({
  site: me.url,
  trailingSlash: "never",
  devToolbar: { enabled: false },
  // Styles are part of each page. For some seconds after a deployment Cloudflare serves the old and the
  // new version side by side, and a page whose style file is on the other version would show without styles.
  build: { format: "file", inlineStylesheets: "always" },
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [sitemap()],
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Anybody",
      cssVariable: "--font-anybody",
      fallbacks: ["Impact", "Haettenschweiler", "Arial Narrow Bold", "sans-serif"],
      options: { variants: [{ src: ["./src/assets/fonts/anybody.woff2"], weight: "600 900", stretch: "54% 80%", style: "normal" }] },
    },
    {
      provider: fontProviders.local(),
      name: "Studio Text",
      cssVariable: "--font-studio-text",
      fallbacks: sans,
      options: { variants: [{ src: ["./src/assets/fonts/studio-text.woff2"], weight: "400 700", style: "normal" }] },
    },
  ],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "form-action 'none'",
        "base-uri 'none'",
        "object-src 'none'",
      ],
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: "attribute" }] },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    build: { cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"] },
  },
});
