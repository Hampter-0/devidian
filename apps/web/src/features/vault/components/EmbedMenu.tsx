import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import type { EmbedProps } from "../../../components/ui/rich-text/embed-context.js";

interface EmbedMenuProps extends Omit<EmbedProps, "onHeading"> {
  headings: string[];
  onHeading: (heading: string) => void;
}

// Which part of a note an embed shows.
export function EmbedMenu({ title, heading, headings, onHeading, onRemove }: EmbedMenuProps) {
  const choice = (id: string, label: string): DropdownMenuItem => ({
    id,
    label,
    checked: id.toLowerCase() === heading.toLowerCase(),
    onSelect: () => {
      onHeading(id);
    },
  });
  const parts = headings.map((name, index) => ({
    ...choice(name, name),
    separated: index === 0,
  }));
  const items = [choice("", "Whole note"), ...parts];
  items.push({
    id: "#remove",
    label: "Remove from this note",
    icon: <Trash2 />,
    separated: true,
    danger: true,
    onSelect: onRemove,
  });
  return (
    <DropdownMenu
      align="end"
      items={items}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label={`Actions for the embed of ${title}`}
        >
          <MoreHorizontal />
        </Button>
      }
    />
  );
}
