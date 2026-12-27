import type { APIRoute, GetStaticPaths } from "astro";
import { getPage, getWork } from "@/lib/content";
import { homePicture, pagePicture } from "@/lib/share";

export const getStaticPaths = (async () => {
  const works = [...(await getWork("job")), ...(await getWork("own"))].filter((w) => w.data.page);
  return [
    { params: { page: "home" }, props: {} },
    { params: { page: "work" }, props: { title: (await getPage("workPage")).heading } },
    { params: { page: "about" }, props: { title: (await getPage("about")).heading } },
    { params: { page: "cv" }, props: { title: (await getPage("cvPage")).heading } },
    ...works.map(({ id, data }) => ({ params: { page: `work/${id}` }, props: { title: data.title, light: data.light } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ title?: string; light?: string }> = async ({ props }) =>
  new Response(props.title ? await pagePicture(props.title, props.light) : await homePicture(), { headers: { "Content-Type": "image/png" } });
