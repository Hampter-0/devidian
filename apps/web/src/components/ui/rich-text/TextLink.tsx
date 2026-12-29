import { useRouter, type RegisteredRouter } from "@tanstack/react-router";
import type { MouseEvent, ReactNode } from "react";

// The path of an address in this app. Files and other answers of the server aren't pages.
function pageOf(href: string) {
  const start = `${window.location.origin}/`;
  if (!href.startsWith(start) || href.startsWith(`${start}api/`)) {
    return undefined;
  }
  return href.slice(start.length - 1);
}

// A link in a text. One to this app opens right here instead of in a new tab.
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  // Not there in a text outside the app, such as a test's.
  const router = useRouter({ warn: false }) as RegisteredRouter | undefined;
  const page = pageOf(href);
  if (!router || !page) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  return (
    <a
      href={href}
      onClick={(event: MouseEvent) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) {
          return;
        }
        event.preventDefault();
        router.history.push(page);
      }}
    >
      {children}
    </a>
  );
}
