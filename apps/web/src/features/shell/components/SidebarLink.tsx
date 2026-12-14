import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";

interface SidebarLinkProps {
  to: LinkProps["to"];
  icon: ReactNode;
  label: string;
  collapsed: boolean;
  onNavigate?: () => void;
  // Off for sections with sub-pages, such as Settings.
  exact?: boolean;
}

export function SidebarLink({
  to,
  icon,
  label,
  collapsed,
  onNavigate,
  exact = true,
}: SidebarLinkProps) {
  const link = (
    <Link
      to={to}
      onClick={onNavigate}
      activeOptions={{ exact }}
      aria-label={label}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-lg px-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-text data-[status=active]:bg-white/8 data-[status=active]:text-text [&_svg]:size-4 [&_svg]:shrink-0",
        collapsed && "justify-center px-0",
      )}
    >
      {icon}
      {!collapsed && <span className="truncate">{label}</span>}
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
