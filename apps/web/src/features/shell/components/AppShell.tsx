import type { Workspace } from "@devidian/shared";
import { useState, type ReactNode } from "react";
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed.js";
import { MobileSidebar } from "./MobileSidebar.js";
import { MobileTopBar } from "./MobileTopBar.js";
import { Sidebar } from "./Sidebar.js";

interface AppShellProps {
  workspace: Workspace;
  children: ReactNode;
  // A render prop so the account menu can adapt to the collapsed sidebar.
  userMenu?: (collapsed: boolean) => ReactNode;
  projects?: (onNavigate?: () => void) => ReactNode;
}

export function AppShell({ workspace, children, userMenu, projects }: AppShellProps) {
  const sidebar = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);

  function openMobileMenu() {
    setMobileOpen(true);
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        workspace={workspace}
        collapsed={sidebar.collapsed}
        onToggleCollapsed={sidebar.toggle}
        userMenu={userMenu?.(sidebar.collapsed)}
        projects={projects}
        className="hidden md:flex"
      />
      <MobileSidebar
        workspace={workspace}
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        userMenu={userMenu?.(false)}
        projects={projects}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar workspace={workspace} onOpenMenu={openMobileMenu} />
        <main className="flex-1 overflow-y-auto pb-10">{children}</main>
      </div>
    </div>
  );
}
