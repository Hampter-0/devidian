import { Link, useLocation, type LinkProps } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

export interface TabLink {
  to: LinkProps["to"];
  params?: LinkProps["params"];
  label: string;
  // Tells tabs with the same label apart.
  id?: string;
  // Shown behind the label.
  icon?: ReactNode;
  // Only on for the page itself, not for the ones under it.
  exact?: boolean;
}

export function TabLinks({ tabs, label }: { tabs: TabLink[]; label: string }) {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // Narrow screens don't fit every tab, so the one that is open comes into view.
  useEffect(() => {
    const row = nav.current;
    const tab = row?.querySelector<HTMLElement>("[data-status=active]");
    if (!row || !tab || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    // Also when the font has loaded, as the tabs are wider then.
    const observer = new ResizeObserver(() => {
      row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    });
    observer.observe(tab);
    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <div className="border-b border-border">
      <nav
        ref={nav}
        aria-label={label}
        className="relative -mb-px flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:px-10"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.id ?? tab.label}
            to={tab.to}
            params={tab.params}
            activeOptions={{ exact: tab.exact ?? false, includeSearch: false }}
            className="shrink-0 border-b-2 border-transparent px-2 pb-2.5 text-sm whitespace-nowrap text-text-muted transition-colors hover:text-text sm:px-3 data-[status=active]:border-obsidian-500 data-[status=active]:text-text"
          >
            {tab.label}
            {tab.icon && <> {tab.icon}</>}
          </Link>
        ))}
      </nav>
    </div>
  );
}
