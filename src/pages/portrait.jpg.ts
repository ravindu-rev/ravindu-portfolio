import type { APIRoute } from "astro";
import { portraitPicture } from "@/lib/share";

export const GET: APIRoute = async () => new Response(await portraitPicture(), { headers: { "Content-Type": "image/jpeg" } });
