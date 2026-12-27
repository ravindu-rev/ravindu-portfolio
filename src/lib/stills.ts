import type { ImageMetadata } from "astro";

/** The four pictures of the live studio at rest, for project pages and for browsers without the studio. */
const files = import.meta.glob<{ default: ImageMetadata }>("../assets/stills/*.webp", { eager: true });
export const stills = Object.fromEntries(Object.entries(files).map(([path, file]) => [path.split("/").pop()!.replace(".webp", ""), file.default]));
