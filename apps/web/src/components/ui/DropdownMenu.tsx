import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export interface DropdownMenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}

interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  header?: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

export function DropdownMenu({
  trigger,
  items,
  header,
  side = "bottom",
  align = "start",
}: DropdownMenuProps) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          side={side}
          align={align}
          sideOffset={6}
          className="z-50 min-w-56 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {header && (
            <>
              <div className="px-2.5 py-2">{header}</div>
              <MenuPrimitive.Separator className="my-1 h-px bg-border" />
            </>
          )}
          {items.map((item) => (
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
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
