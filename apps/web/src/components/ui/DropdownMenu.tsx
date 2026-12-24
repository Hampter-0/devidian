import { Check, ChevronRight } from "lucide-react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import { Fragment, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { usePickAfterClose } from "./use-pick-after-close.js";
import { useQuietFocusReturn } from "./use-quiet-focus-return.js";

export interface DropdownMenuItem {
  // Tells items with the same label apart.
  id?: string;
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  danger?: boolean;
  // Turns the item into a submenu.
  items?: DropdownMenuItem[];
  checked?: boolean;
  // Starts a new group of items with a line above it.
  separated?: boolean;
  // Keys that do the same, shown at the end of the item.
  shortcut?: string;
}

export const MENU_ITEM =
  "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text outline-none select-none data-[highlighted]:bg-border/70 data-[state=open]:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted";
// Long menus scroll instead of running off a small screen.
export const MENU_CONTENT =
  "z-50 max-h-[min(28rem,var(--radix-dropdown-menu-content-available-height))] min-w-56 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40";

interface ItemProps {
  item: DropdownMenuItem;
  onPick: (action?: () => void) => void;
}

function Item({ item, onPick }: ItemProps) {
  if (item.items) {
    return (
      <MenuPrimitive.Sub>
        <MenuPrimitive.SubTrigger className={MENU_ITEM}>
          {item.icon}
          <span className="flex-1">{item.label}</span>
          <ChevronRight />
        </MenuPrimitive.SubTrigger>
        <MenuPrimitive.Portal>
          <MenuPrimitive.SubContent sideOffset={4} collisionPadding={8} className={MENU_CONTENT}>
            {item.items.map((child) => (
              <Fragment key={child.id ?? child.label}>
                {child.separated && <MenuPrimitive.Separator className="my-1 h-px bg-border" />}
                <Item item={child} onPick={onPick} />
              </Fragment>
            ))}
          </MenuPrimitive.SubContent>
        </MenuPrimitive.Portal>
      </MenuPrimitive.Sub>
    );
  }
  return (
    <MenuPrimitive.Item
      onSelect={() => {
        onPick(item.onSelect);
      }}
      className={cn(MENU_ITEM, item.danger && "text-danger [&_svg]:text-danger")}
    >
      {item.icon}
      <span className="max-w-72 flex-1 truncate">{item.label}</span>
      {item.shortcut && (
        <span aria-hidden className="text-xs text-text-muted">
          {item.shortcut}
        </span>
      )}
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
  // Off for a menu inside a panel, so a click outside both closes both.
  modal?: boolean;
}

export function DropdownMenu({
  trigger,
  items,
  modal = true,
  header,
  side = "bottom",
  align = "start",
}: DropdownMenuProps) {
  const quiet = useQuietFocusReturn();
  const { pick, onCloseAutoFocus } = usePickAfterClose(quiet.onCloseAutoFocus);
  return (
    <MenuPrimitive.Root modal={modal}>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          {...quiet}
          onCloseAutoFocus={onCloseAutoFocus}
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={MENU_CONTENT}
        >
          {header && (
            <>
              <div className="px-2.5 py-2">{header}</div>
              <MenuPrimitive.Separator className="my-1 h-px bg-border" />
            </>
          )}
          {items.map((item) => (
            <Fragment key={item.id ?? item.label}>
              {item.separated && <MenuPrimitive.Separator className="my-1 h-px bg-border" />}
              <Item item={item} onPick={pick} />
            </Fragment>
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
