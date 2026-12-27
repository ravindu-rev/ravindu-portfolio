import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// A missing or overlong field stops the build, so nothing half-finished goes live.
const title = z.string().max(60);
const description = z.string().min(110).max(160);
const link = z.strictObject({ label: z.string().max(40), url: z.url() });
const month = z.string().regex(/^\d{4}-\d{2}$/);

/** Projects: jobs, and products of my own. One Markdown file each. */
const work = defineCollection({
  loader: glob({ base: "./src/content/work", pattern: "*.md" }),
  schema: z
    .strictObject({
      title: z.string().max(48),
      kind: z.enum(["job", "own"]),
      order: z.number().int(),
      company: z.string().optional(),
      role: z.string().max(40),
      period: z.string().max(40).optional(),
      summary: z.string().max(170),
      result: z.string().max(90).optional(),
      tools: z.array(z.string()).min(1).max(8),
      links: z.array(link).max(5),
      /** Whether the project has a page of its own. Then the two fields for search engines are needed. */
      page: z.boolean(),
      seoTitle: title.optional(),
      description: description.optional(),
      /** The colour of the light this product has in the studio, and its name on the colour card. */
      light: z.string().regex(/^#[0-9A-F]{6}$/).optional(),
      name: z.string().max(12).optional(),
    })
    .refine((w) => !w.page || (w.seoTitle && w.description), "A project with a page needs seoTitle and description")
    .refine((w) => w.kind === "job" || (w.light && w.name), "A product needs a light and a name"),
});

/** Positions, newest first by order. The list on Home, the CV page and the PDF all read these files. */
const cv = defineCollection({
  loader: glob({ base: "./src/content/cv", pattern: "*.md" }),
  schema: z.strictObject({
    role: z.string(),
    company: z.string(),
    type: z.enum(["staff", "contract"]),
    start: month,
    end: month.optional(),
    note: z.string().max(110).optional(),
    order: z.number().int(),
  }),
});

const page = <T extends z.ZodRawShape>(name: string, shape: T) =>
  defineCollection({ loader: glob({ base: "./src/content/pages", pattern: `${name}.yaml` }), schema: z.strictObject({ title, description, ...shape }) });
const heading = z.string().max(40);

const home = page("home", {
  portraitAlt: z.string(),
  hero: z.strictObject({ role: z.string(), line: z.string().max(90), cv: z.string(), email: z.string(), card: z.string().max(60) }),
  stories: z.array(z.strictObject({ project: reference("work"), title: z.string().max(46), text: z.string(), caption: z.string().max(130), link: z.string() })).length(4),
  experience: z.strictObject({ heading, intro: z.string(), link: z.string() }),
  products: z.strictObject({ heading, intro: z.string(), items: z.array(z.strictObject({ project: reference("work"), line: z.string().max(110) })).length(6) }),
});
const workPage = page("work", { heading, intro: z.string(), job: heading, own: heading });
const about = page("about", {
  heading,
  sections: z.array(z.strictObject({ heading, text: z.string().optional(), points: z.array(z.strictObject({ title: z.string(), text: z.string() })).optional() })),
  facts: z.array(z.strictObject({ label: z.string(), value: z.string() })).min(4).max(6),
});
const cvPage = page("cv", {
  heading,
  summary: z.string(),
  skills: z.array(z.strictObject({ group: z.string(), items: z.array(z.string()) })),
  projects: z.array(reference("work")),
  education: z.array(z.strictObject({ degree: z.string(), school: z.string(), status: z.string() })),
  languages: z.array(z.strictObject({ name: z.string(), level: z.string() })),
});
const contact = defineCollection({
  loader: glob({ base: "./src/content/pages", pattern: "contact.yaml" }),
  schema: z.strictObject({ heading, intro: z.string() }),
});
const notFound = page("not-found", { heading, text: z.string() });

export const collections = { work, cv, home, workPage, about, cvPage, contact, notFound };
