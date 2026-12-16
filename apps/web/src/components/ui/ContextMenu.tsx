import { ContextMenu as MenuPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import type { DropdownMenuItem } from "./DropdownMenu.js";

// A list of menu items in groups; a line separates the groups.
export type ContextMenuGroups = DropdownMenuItem[][];

interface ContextMenuProps {
  children: ReactNode;
  groups: ContextMenuGroups;
}

// Opens on right-click (or long-press on touch) over its child.
export function ContextMenu({ children, groups }: ContextMenuProps) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild>{children}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content className="z-50 min-w-56 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40">
          {groups.map((group, index) => (
            <MenuPrimitive.Group key={group[0]?.label ?? index}>
              {index > 0 && <MenuPrimitive.Separator className="my-1 h-px bg-border" />}
              {group.map((item) => (
                <MenuPrimitive.Item
                  key={item.label}
                  onSelect={item.onSelect}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text outline-none select-none data-[highlighted]:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted",
                    item.danger && "text-danger [&_svg]:text-danger",
                  )}
                >
                  {item.icon}
                  {item.label}
                </MenuPrimitive.Item>
              ))}
            </MenuPrimitive.Group>
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
