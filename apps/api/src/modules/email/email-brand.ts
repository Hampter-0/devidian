import type { Workspace } from "@devidian/shared";
import type { Env } from "../../config/env.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import type { EmailBrand } from "./templates/layout.js";

// Mail clients can't show SVG, so then it is the icon, which is always a PNG, or only the name.
function imageOf({ logoUrl, iconUrl }: Workspace) {
  if (logoUrl && !logoUrl.endsWith(".svg")) {
    return logoUrl;
  }
  if (iconUrl) {
    return iconUrl;
  }
  if (logoUrl) {
    return undefined;
  }
  return "/email-logo.png";
}

export async function emailBrand(
  workspace: Pick<WorkspaceService, "get">,
  env: Env,
): Promise<EmailBrand> {
  const current = await workspace.get();
  const { name, accent } = current;
  const appUrl = env.APP_URL;
  const image = imageOf(current);
  if (!image) {
    return { name, accent, appUrl };
  }
  return { name, accent, appUrl, logoUrl: `${appUrl}${image}` };
}
