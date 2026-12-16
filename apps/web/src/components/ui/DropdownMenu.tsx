import { Check, ChevronRight } from "lucide-react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export interface DropdownMenuItem {
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  danger?: boolean;
  // Turns the item into a submenu.
  items?: DropdownMenuItem[];
  checked?: boolean;
}

export const MENU_ITEM =
  "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text outline-none select-none data-[highlighted]:bg-border/70 data-[state=open]:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted";
export const MENU_CONTENT =
  "z-50 min-w-56 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40";

function Item({ item }: { item: DropdownMenuItem }) {
  if (item.items) {
    return (
      <MenuPrimitive.Sub>
        <MenuPrimitive.SubTrigger className={MENU_ITEM}>
          {item.icon}
          <span className="flex-1">{item.label}</span>
          <ChevronRight />
        </MenuPrimitive.SubTrigger>
        <MenuPrimitive.Portal>
          <MenuPrimitive.SubContent sideOffset={4} className={MENU_CONTENT}>
            {item.items.map((child) => (
              <Item key={child.label} item={child} />
            ))}
          </MenuPrimitive.SubContent>
        </MenuPrimitive.Portal>
      </MenuPrimitive.Sub>
    );
  }
  return (
    <MenuPrimitive.Item
      onSelect={item.onSelect}
      className={cn(MENU_ITEM, item.danger && "text-danger [&_svg]:text-danger")}
    >
      {item.icon}
      <span className="flex-1">{item.label}</span>
      {item.checked && <Check />}
    </MenuPrimitive.Item>
  );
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
        <MenuPrimitive.Content side={side} align={align} sideOffset={6} className={MENU_CONTENT}>
          {header && (
            <>
              <div className="px-2.5 py-2">{header}</div>
              <MenuPrimitive.Separator className="my-1 h-px bg-border" />
            </>
          )}
          {items.map((item) => (
            <Item key={item.label} item={item} />
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
