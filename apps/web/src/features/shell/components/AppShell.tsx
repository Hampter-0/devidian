import type { Workspace } from "@devidian/shared";
import { useState, type ReactNode } from "react";
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed.js";
import { MobileSidebar } from "./MobileSidebar.js";
import { MobileTopBar } from "./MobileTopBar.js";
import { Sidebar } from "./Sidebar.js";

interface AppShellProps {
  workspace: Workspace;
  children: ReactNode;
  // How much there is to read in the inbox.
  unread?: number;
  // Left out for who can't chat.
  unreadMessages?: number;
  onSearch?: () => void;
  // A render prop so the account menu can adapt to the collapsed sidebar.
  userMenu?: (collapsed: boolean) => ReactNode;
  projects?: (onNavigate?: () => void) => ReactNode;
}

export function AppShell(props: AppShellProps) {
  const { workspace, children, unread, unreadMessages, onSearch, userMenu, projects } = props;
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
        unread={unread}
        unreadMessages={unreadMessages}
        onSearch={onSearch}
        onToggleCollapsed={sidebar.toggle}
        userMenu={userMenu?.(sidebar.collapsed)}
        projects={projects}
        className="hidden md:flex"
      />
      <MobileSidebar
        workspace={workspace}
        open={mobileOpen}
        unread={unread}
        unreadMessages={unreadMessages}
        onOpenChange={setMobileOpen}
        userMenu={userMenu?.(false)}
        projects={projects}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar workspace={workspace} onOpenMenu={openMobileMenu} onSearch={onSearch} />
        {/* A view such as the board can ask to fill the page exactly instead of scrolling it. */}
        <main className="min-h-0 flex-1 overflow-y-auto pb-10 has-data-fill-page:flex has-data-fill-page:flex-col has-data-fill-page:pb-0">
          {children}
        </main>
      </div>
    </div>
  );
}
