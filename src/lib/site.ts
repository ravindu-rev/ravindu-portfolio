import { me } from "@/config/me";

/** The public address of a page: no .html, no trailing slash. */
export function pagePath(pathname: string): string {
  const clean = pathname.replace(/\.html$/, "").replace(/\/index$/, "").replace(/\/+$/, "");
  return clean || "/";
}

export const absolute = (path: string) => new URL(path, me.url).href;

/** The picture shown when a page is shared, made at build time by src/pages/og/[...page].png.ts. */
export const shareImage = (path: string) => absolute(`/og${path === "/" ? "/home" : path}.png`);

const personId = `${me.url}/#person`;

export const person = {
  "@type": "Person",
  "@id": personId,
  name: me.name,
  givenName: me.first,
  familyName: me.last,
  jobTitle: me.role,
  url: `${me.url}/`,
  image: `${me.url}/portrait.jpg`,
  email: me.email,
  address: { "@type": "PostalAddress", addressCountry: me.country },
  worksFor: { "@type": "Organization", name: "Fidenz Technologies" },
  affiliation: { "@type": "Organization", "@id": `${me.company.url}/#organization`, name: me.company.name, url: `${me.company.url}/`, founder: { "@id": personId } },
  sameAs: [me.github, me.linkedin],
};

export const website = {
  "@type": "WebSite",
  "@id": `${me.url}/#website`,
  name: me.name,
  url: `${me.url}/`,
  inLanguage: "en",
  publisher: { "@id": personId },
};

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbs(trail: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absolute(c.path) })),
  };
}
