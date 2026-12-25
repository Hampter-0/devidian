import type { Workspace } from "@devidian/shared";
import type { ReactNode } from "react";
import {
  CheckSquare,
  Home,
  Inbox,
  Layers,
  MessageCircle,
  PanelLeft,
  Settings,
  X,
} from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { WorkspaceLogo } from "../../../components/ui/WorkspaceLogo.js";
import { cn } from "../../../lib/cn.js";
import { SearchButton } from "./SearchButton.js";
import { SidebarLink } from "./SidebarLink.js";
import { VaultIcon } from "../../../components/ui/VaultIcon.js";

interface SidebarProps {
  workspace: Workspace;
  collapsed: boolean;
  unread?: number;
  // Left out for who can't chat.
  unreadMessages?: number;
  onSearch?: () => void;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
  userMenu?: ReactNode;
  // Rendered below the main links; receives onNavigate so the mobile menu can close.
  projects?: (onNavigate?: () => void) => ReactNode;
  className?: string;
}

export function Sidebar({
  workspace,
  collapsed,
  unread,
  unreadMessages,
  onSearch,
  onToggleCollapsed,
  onNavigate,
  onClose,
  userMenu,
  projects,
  className,
}: SidebarProps) {
  const linkProps = { collapsed, onNavigate };

  return (
    <aside
      className={cn(
        "flex h-full w-60 shrink-0 flex-col gap-5 border-r border-border bg-panel p-3",
        collapsed && "w-16",
        className,
      )}
    >
      <div className={cn("flex h-8 items-center gap-2 px-2", collapsed && "justify-center px-0")}>
        <WorkspaceLogo logoUrl={workspace.logoUrl} size={22} />
        {!collapsed && <span className="truncate font-semibold">{workspace.name}</span>}
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close navigation"
            onClick={onClose}
            className="ml-auto -mr-1 [&_svg]:size-5"
          >
            <X />
          </Button>
        )}
      </div>

      {onSearch && <SearchButton collapsed={collapsed} onClick={onSearch} />}

      <nav aria-label="Main" className="flex flex-col gap-0.5">
        <SidebarLink to="/" icon={<Home />} label="Home" {...linkProps} />
        <SidebarLink
          to="/inbox"
          icon={<Inbox />}
          label="Inbox"
          count={unread}
          exact={false}
          {...linkProps}
        />
        {unreadMessages !== undefined && (
          <SidebarLink
            to="/chat"
            icon={<MessageCircle />}
            label="Chat"
            count={unreadMessages}
            exact={false}
            {...linkProps}
          />
        )}
        <SidebarLink to="/my-tasks" icon={<CheckSquare />} label="My tasks" {...linkProps} />
        <SidebarLink to="/views" icon={<Layers />} label="Views" exact={false} {...linkProps} />
        <SidebarLink to="/vault" icon={<VaultIcon />} label="Vaults" exact={false} {...linkProps} />
      </nav>

      {!collapsed && projects?.(onNavigate)}

      <div className="mt-auto flex flex-col gap-0.5">
        <SidebarLink
          to="/settings"
          icon={<Settings />}
          label="Settings"
          exact={false}
          {...linkProps}
        />
        {onToggleCollapsed && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapsed}
            aria-label="Toggle sidebar"
            aria-expanded={!collapsed}
            className={cn("justify-start px-2", collapsed && "justify-center px-0")}
          >
            <PanelLeft />
            {!collapsed && <span>Collapse</span>}
          </Button>
        )}
        {userMenu && <div className="mt-2 border-t border-border pt-2">{userMenu}</div>}
      </div>
    </aside>
  );
}
