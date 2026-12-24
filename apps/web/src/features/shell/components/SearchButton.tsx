import { Search } from "lucide-react";
import { Tooltip } from "../../../components/ui/Tooltip.js";
import { cn } from "../../../lib/cn.js";
import { shortcutLabel } from "../../../lib/shortcut-label.js";

interface SearchButtonProps {
  collapsed: boolean;
  onClick: () => void;
}

export function SearchButton({ collapsed, onClick }: SearchButtonProps) {
  const shortcut = shortcutLabel("K");
  const button = (
    <button
      type="button"
      aria-label="Search"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={onClick}
      className={cn(
        "flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border px-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-text [&_svg]:size-4 [&_svg]:shrink-0",
        collapsed && "justify-center px-0",
      )}
    >
      <Search />
      {!collapsed && (
        <>
          <span>Search</span>
          <kbd className="ml-auto font-sans text-xs text-text-muted/70 pointer-coarse:hidden">
            {shortcut}
          </kbd>
        </>
      )}
    </button>
  );
  if (!collapsed) {
    return button;
  }
  return (
    <Tooltip content={`Search (${shortcut})`} side="right">
      {button}
    </Tooltip>
  );
}
