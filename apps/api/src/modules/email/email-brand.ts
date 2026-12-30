import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Env } from "../../config/env.js";
import { detectImageType } from "../../uploads/image-type.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import type { EmailBrand } from "./templates/layout.js";

type Images = Pick<WorkspaceService, "get" | "readImage">;

async function defaultLogo({ WEB_DIST_DIR = "../../public" }: Env) {
  try {
    return await readFile(join(WEB_DIST_DIR, "email-logo.png"));
  } catch {
    return undefined;
  }
}

function usable(content: Buffer | undefined) {
  const contentType = content && detectImageType(content)?.mimeType;
  // Mail apps can't show SVG.
  if (!content || !contentType || contentType === "image/svg+xml") {
    return undefined;
  }
  return { content, contentType };
}

async function logoOf(workspace: Images, env: Env) {
  const logo = await workspace.readImage("logo");
  const own = usable(logo) ?? usable(await workspace.readImage("icon"));
  // With a logo of their own that can't be shown, it is only the name.
  if (own || logo) {
    return own;
  }
  return usable(await defaultLogo(env));
}

export async function emailBrand(workspace: Images, env: Env): Promise<EmailBrand> {
  const [{ name, accent }, logo] = await Promise.all([workspace.get(), logoOf(workspace, env)]);
  return { name, accent, appUrl: env.APP_URL, logo };
}
