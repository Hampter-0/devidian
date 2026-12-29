import { accentTones, type Workspace } from "@devidian/shared";
import { useEffect } from "react";

function showIcon(url: string) {
  const [first, ...others] = document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
  if (!first || first.getAttribute("href") === url) {
    return;
  }
  for (const link of others) {
    link.remove();
  }
  first.removeAttribute("type");
  first.removeAttribute("sizes");
  first.href = url;
}

// The server puts these in the page too; this is for changes while the app is open.
export function useBranding({ accent, iconUrl, logoUrl }: Workspace) {
  const icon = iconUrl ?? logoUrl ?? "/favicon.svg";

  useEffect(() => {
    for (const [name, value] of Object.entries(accentTones(accent))) {
      document.documentElement.style.setProperty(name, value);
    }
  }, [accent]);

  useEffect(() => {
    showIcon(icon);
  }, [icon]);
}
