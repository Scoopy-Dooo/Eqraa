import { NextRequest } from "next/server";
import { AVATAR_ENUMS } from "@/lib/avataaars";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("cfg");
  if (!raw) return new Response("missing cfg", { status: 400 });

  let parsed: Record<string, string>;
  try { parsed = JSON.parse(raw); } catch { return new Response("bad cfg", { status: 400 }); }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed)) {
    const allowed = AVATAR_ENUMS[key];
    if (!allowed || typeof value !== "string" || !allowed.includes(value)) continue;
    params.set(key, value);
  }
  if (params.toString().length === 0) return new Response("empty cfg", { status: 400 });
  params.set("avatarStyle", "Circle");

  const upstream = `https://avataaars.io/?${params.toString()}`;
  try {
    const res = await fetch(upstream, { next: { revalidate: 86_400 } });
    if (!res.ok) return new Response("upstream error", { status: 502 });
    const body = await res.arrayBuffer();
    return new Response(body, {
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "image/png",
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  } catch {
    return new Response("fetch failed", { status: 502 });
  }
}
