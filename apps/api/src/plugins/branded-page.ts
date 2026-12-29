import { accentTones, type Workspace } from "@devidian/shared";
import { escapeHtml } from "../modules/email/templates/escape.js";

function shades(accent: string | null) {
  return Object.entries(accentTones(accent))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
}

// Puts the name, icon and colour of the workspace in the page itself, so it never shows up as
// Devidian first, and links to it in a chat look right too.
export function brandedPage(html: string, workspace: Workspace, appUrl: string) {
  const name = escapeHtml(workspace.name);
  let page = html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${name}</title>`)
    .replace(/(property="og:title" content=")[^"]*/, (_, start: string) => start + name);
  if (workspace.accent) {
    const style = shades(workspace.accent);
    page = page.replace("<html", () => `<html style="${style}"`);
  }
  const icon = workspace.iconUrl ?? workspace.logoUrl;
  if (!icon) {
    return page;
  }
  return page
    .replace(/\s*<link rel="icon"[^>]*>/g, "")
    .replace("</head>", () => `  <link rel="icon" href="${icon}" />\n  </head>`)
    .replace(/(property="og:image" content=")[^"]*/, (_, start: string) => start + appUrl + icon);
}

export function brandedManifest(manifest: string, { name, iconUrl }: Workspace) {
  const branded = { ...(JSON.parse(manifest) as object), name, short_name: name };
  if (!iconUrl) {
    return branded;
  }
  const icon = { src: iconUrl, sizes: "512x512", type: "image/png" };
  return { ...branded, icons: [icon] };
}
