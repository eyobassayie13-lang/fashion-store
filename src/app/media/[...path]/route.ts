import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { uploadRoot } from "@/server/uploads";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };

/** Serves admin-uploaded images from UPLOAD_DIR (files added at runtime are not served from /public after a build). */
export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path: parts } = await ctx.params;
  const root = uploadRoot();
  const target = path.resolve(/* turbopackIgnore: true */ root, ...parts);
  const type = TYPES[path.extname(target).toLowerCase()];
  // Reject traversal outside the upload folder and anything that isn't an image we wrote.
  if (!target.startsWith(root + path.sep) || !type || parts.some((p) => p.startsWith("."))) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const info = await stat(target);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const body = await readFile(target);
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(body.length),
        // File names are content-unique (random) so they can be cached for a long time.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
