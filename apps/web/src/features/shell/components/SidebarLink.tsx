import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";

interface SidebarLinkProps {
  to: LinkProps["to"];
  icon: ReactNode;
  label: string;
  // How many unread things there are behind it.
  count?: number;
  collapsed: boolean;
  onNavigate?: () => void;
  // Off for sections with sub-pages, such as Settings.
  exact?: boolean;
}

function CountBadge({ count, collapsed }: { count: number; collapsed: boolean }) {
  if (collapsed) {
    return <span className="absolute top-1 right-2.5 size-2 rounded-full bg-obsidian-500" />;
  }
  let shown = String(count);
  if (count > 99) {
    shown = "99+";
  }
  return (
    <span className="ml-auto rounded-full bg-obsidian-500 px-1.5 text-xs/5 font-medium text-on-accent tabular-nums">
      {shown}
    </span>
  );
}

export function SidebarLink({
  to,
  icon,
  label,
  count = 0,
  collapsed,
  onNavigate,
  exact = true,
}: SidebarLinkProps) {
  let name = label;
  if (count > 0) {
    name = `${label}, ${String(count)} unread`;
  }
  const link = (
    <Link
      to={to}
      onClick={onNavigate}
      activeOptions={{ exact }}
      aria-label={name}
      className={cn(
        "relative flex h-8 items-center gap-2.5 rounded-lg px-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-text data-[status=active]:bg-white/8 data-[status=active]:text-text [&_svg]:size-4 [&_svg]:shrink-0",
        collapsed && "justify-center px-0",
      )}
    >
      {icon}
      {!collapsed && <span className="truncate">{label}</span>}
      {count > 0 && <CountBadge count={count} collapsed={collapsed} />}
    </Link>
  );

  if (!collapsed) {
    return link;
  }

  return (
    <Tooltip content={label} side="right">
      {link}
    </Tooltip>
  );
}
