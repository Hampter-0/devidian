import type { Workspace } from "@devidian/shared";
import { Menu, Search } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { WorkspaceLogo } from "../../../components/ui/WorkspaceLogo.js";

interface MobileTopBarProps {
  workspace: Workspace;
  onOpenMenu: () => void;
  onSearch?: () => void;
}

export function MobileTopBar({ workspace, onOpenMenu, onSearch }: MobileTopBarProps) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
      <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={onOpenMenu}>
        <Menu />
      </Button>
      <WorkspaceLogo logoUrl={workspace.logoUrl} size={20} />
      <span className="truncate font-semibold">{workspace.name}</span>
      {onSearch && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search"
          onClick={onSearch}
          className="ml-auto"
        >
          <Search />
        </Button>
      )}
    </div>
  );
}
