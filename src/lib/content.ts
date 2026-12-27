import { getCollection, getEntry, type CollectionEntry } from "astro:content";

export type Work = CollectionEntry<"work">;
export type Position = CollectionEntry<"cv">;

const byOrder = (a: { data: { order: number } }, b: { data: { order: number } }) => a.data.order - b.data.order;

export const getWork = async (kind: "job" | "own") => (await getCollection("work", (w) => w.data.kind === kind)).sort(byOrder);
export const getPositions = async () => (await getCollection("cv")).sort(byOrder);

/** A fixed page: its texts are one file in src/content/pages. */
export async function getPage<C extends "home" | "workPage" | "about" | "cvPage" | "contact" | "notFound">(name: C): Promise<CollectionEntry<C>["data"]> {
  const [entry] = await getCollection(name);
  return entry.data as CollectionEntry<C>["data"];
}

export const getProject = async (reference: { collection: "work"; id: string }) => (await getEntry(reference))!;

const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const month = (value: string) => `${names[Number(value.slice(5)) - 1]} ${value.slice(0, 4)}`;
/** "August 2024 to today" */
export const period = ({ start, end }: { start: string; end?: string }) => `${month(start)} to ${end ? month(end) : "today"}`;
