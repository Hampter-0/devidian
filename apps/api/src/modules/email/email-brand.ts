import type { Env } from "../../config/env.js";
import type { WorkspaceService } from "../workspace/workspace.service.js";
import type { EmailBrand } from "./templates/layout.js";

export async function emailBrand(workspace: WorkspaceService, env: Env): Promise<EmailBrand> {
  const { name, logoUrl } = await workspace.get();
  const appUrl = env.APP_URL;
  if (!logoUrl) {
    return { name, appUrl, logoUrl: `${appUrl}/email-logo.png` };
  }
  // Mail clients can't show SVG, so an SVG logo falls back to the workspace name.
  if (logoUrl.endsWith(".svg")) {
    return { name, appUrl };
  }
  return { name, appUrl, logoUrl: `${appUrl}${logoUrl}` };
}
