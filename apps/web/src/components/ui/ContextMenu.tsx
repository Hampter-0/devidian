import { Check, ChevronRight } from "lucide-react";
import { ContextMenu as MenuPrimitive } from "radix-ui";
import { Fragment, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { MENU_CONTENT, MENU_ITEM, type DropdownMenuItem } from "./DropdownMenu.js";
import { usePickAfterClose } from "./use-pick-after-close.js";

// A list of menu items in groups; a line separates the groups.
export type ContextMenuGroups = DropdownMenuItem[][];

interface ContextMenuProps {
  children: ReactNode;
  groups: ContextMenuGroups;
}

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
          <MenuPrimitive.SubContent sideOffset={4} className={MENU_CONTENT}>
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

// Opens on right-click (or long-press on touch) over its child.
export function ContextMenu({ children, groups }: ContextMenuProps) {
  const { pick, onCloseAutoFocus } = usePickAfterClose();
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild>{children}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content onCloseAutoFocus={onCloseAutoFocus} className={MENU_CONTENT}>
          {groups.map((group, index) => (
            <MenuPrimitive.Group key={group[0]?.label ?? index}>
              {index > 0 && <MenuPrimitive.Separator className="my-1 h-px bg-border" />}
              {group.map((item) => (
                <Item key={item.label} item={item} onPick={pick} />
              ))}
            </MenuPrimitive.Group>
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
