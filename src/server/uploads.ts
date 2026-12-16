import "server-only";
import path from "node:path";

/** Folder for admin-uploaded images (outside the build; served by /media/[...path]). */
export function uploadRoot(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./storage/uploads");
}
