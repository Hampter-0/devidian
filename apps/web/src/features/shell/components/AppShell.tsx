import { useState, type ReactNode } from "react";
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed.js";
import { MobileSidebar } from "./MobileSidebar.js";
import { MobileTopBar } from "./MobileTopBar.js";
import { Sidebar } from "./Sidebar.js";

interface AppShellProps {
  children: ReactNode;
  // A render prop so the account menu can adapt to the collapsed sidebar.
  userMenu?: (collapsed: boolean) => ReactNode;
}

export function AppShell({ children, userMenu }: AppShellProps) {
  const sidebar = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);

  function openMobileMenu() {
    setMobileOpen(true);
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        collapsed={sidebar.collapsed}
        onToggleCollapsed={sidebar.toggle}
        userMenu={userMenu?.(sidebar.collapsed)}
        className="hidden md:flex"
      />
      <MobileSidebar open={mobileOpen} onOpenChange={setMobileOpen} userMenu={userMenu?.(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar onOpenMenu={openMobileMenu} />
        <main className="flex-1 overflow-y-auto pb-10">{children}</main>
      </div>
    </div>
  );
}
