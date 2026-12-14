import { Link, type LinkProps } from "@tanstack/react-router";

export interface TabLink {
  to: LinkProps["to"];
  params?: LinkProps["params"];
  label: string;
}

export function TabLinks({ tabs, label }: { tabs: TabLink[]; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 border-b border-border px-6 md:px-10">
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          to={tab.to}
          params={tab.params}
          className="-mb-px border-b-2 border-transparent px-3 pb-2.5 text-sm text-text-muted transition-colors hover:text-text data-[status=active]:border-obsidian-500 data-[status=active]:text-text"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
