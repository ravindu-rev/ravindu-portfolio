# ravindu.revington.co

The portfolio of Ravindu Wijegunawardhana. Static pages, built with [Astro](https://astro.build) and served by Cloudflare. All text lives in this repository.

## Start

You need Node.js 22.23 or later and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Checks the types and every text file against its rules |
| `pnpm build` | Builds the site into `dist/` |
| `pnpm test` | Reads the built site: titles, links, sitemap, forgotten placeholders, and whether the PDF says the same as the CV page. `--external` also asks the other websites we link to |
| `pnpm cv` | Prints the CV page as a PDF. Needs Google Chrome |
| `pnpm preview` | Serves the built site |

## Change the texts

| Text | Where |
| --- | --- |
| Projects | One file for each in `src/content/work/`. With `page: true` it gets a page of its own |
| Jobs, dates and results | One file for each position in `src/content/cv/`. The start page, the CV page and the PDF all read them from there |
| Everything else | One file for each page in `src/content/pages/` |
| Name, email address and links | [src/config/me.ts](src/config/me.ts) |

If something is missing or too long, the build stops and names the field. The rules are in [src/content.config.ts](src/content.config.ts).

After a change to the CV, make the PDF again. `pnpm test` fails until you do.

```sh
pnpm build && pnpm cv && pnpm build
```

## How the start page works

The person takes the place of the I in RAVINDU, in front of a studio wall. The pointer is the lamp.

- **Light.** The photo already contains the light of the studio lamp. A relief of the person, one small picture with the direction of every surface, says how much more or less light another lamp would bring. With a white lamp in its first place, the photo looks exactly as it was taken.
- **Shadow.** The same photo, looked up from the wall towards the lamp and blurred with 16 samples.
- **Points.** There are 14,400 of them, one for each second of four hours. Their places in all pictures are stored in one texture, and the vertex shader moves them from one picture to the next. How far they have come depends only on how far the page is scrolled.
- **No library.** It is plain WebGL 2 in about 1,100 lines, in [src/scripts/studio](src/scripts/studio). It draws only when something changes, and it uses fewer pixels when a graphics card is slow.
- **Without it.** Visitors who asked for less motion, and browsers without WebGL 2, get the same page with still pictures. All text is ordinary text.

## Go live

`pnpm run deploy` puts the built site online. A push to `main` checks, builds and deploys it, if the repository has the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

This repository is public. Before every push, [scripts/private.mjs](scripts/private.mjs) looks for phone numbers, private words, large files and photos that do not belong here.

## Licence

The code is under the [Apache License 2.0](LICENSE). It does **not** cover the photo of Ravindu Wijegunawardhana, the texts in `src/content` or the CV: all rights to them are reserved. The fonts are under the [SIL Open Font License 1.1](src/assets/fonts/OFL.txt).
