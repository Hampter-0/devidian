import { MoreHorizontal } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ContextMenu } from "../../../components/ui/ContextMenu.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { cn } from "../../../lib/cn.js";
import { itemMenu } from "../item-menu.js";
import { useVaultContext } from "../vault-context.js";
import type { TreeItem } from "../vault-tree.js";

interface TreeRowProps {
  item: TreeItem;
  depth: number;
  current?: boolean;
  // The row's button or the field that takes its place.
  children: ReactNode;
}

// A line in the tree, with its menu under the right mouse button and behind the dots.
export function TreeRow({ item, depth, current = false, children }: TreeRowProps) {
  const context = useVaultContext();
  const items = itemMenu(context, item);
  const indent = { "--indent": `${String(depth * 0.875 + 0.375)}rem` } as CSSProperties;
  return (
    <ContextMenu groups={[items]}>
      <div
        {...context.drag.source(item)}
        style={indent}
        className={cn(
          "group/row flex h-8 items-center gap-1 rounded-md pr-1 pl-(--indent) text-sm text-text-muted hover:bg-panel-raised hover:text-text",
          current && "bg-panel-raised text-text",
        )}
      >
        {children}
        <DropdownMenu
          align="end"
          items={items}
          trigger={
            <button
              type="button"
              aria-label={`Actions for ${item.name}`}
              className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted group-hover/row:opacity-100 hover:bg-border/70 hover:text-text focus-visible:opacity-100 data-[state=open]:opacity-100 md:opacity-0 [&_svg]:size-4"
            >
              <MoreHorizontal />
            </button>
          }
        />
      </div>
    </ContextMenu>
  );
}
