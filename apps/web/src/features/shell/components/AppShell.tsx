import { useState, type ReactNode } from "react";
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed.js";
import { MobileSidebar } from "./MobileSidebar.js";
import { MobileTopBar } from "./MobileTopBar.js";
import { Sidebar } from "./Sidebar.js";

export function AppShell({ children }: { children: ReactNode }) {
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
        className="hidden md:flex"
      />
      <MobileSidebar open={mobileOpen} onOpenChange={setMobileOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar onOpenMenu={openMobileMenu} />
        <main className="flex-1 overflow-y-auto pb-10">{children}</main>
      </div>
    </div>
  );
}
