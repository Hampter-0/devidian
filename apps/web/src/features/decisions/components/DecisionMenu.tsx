import type { Poll } from "@devidian/shared";
import { Lock, LockOpen, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";

interface DecisionMenuProps {
  decision: Poll;
  onEdit: () => void;
  onClosed: (closed: boolean) => void;
  // Takes the outcome away again.
  onReopen: () => void;
  onDelete: () => void;
}

export function DecisionMenu(props: DecisionMenuProps) {
  const { decision, onEdit, onClosed, onReopen, onDelete } = props;
  const items: DropdownMenuItem[] = [
    { label: "Edit decision", icon: <Pencil />, onSelect: onEdit },
  ];
  if (!decision.closed) {
    items.push({
      label: "End voting",
      icon: <Lock />,
      onSelect: () => {
        onClosed(true);
      },
    });
  }
  if (decision.closed) {
    items.push({
      label: "Open voting again",
      icon: <LockOpen />,
      onSelect: () => {
        if (decision.outcome) {
          onReopen();
          return;
        }
        onClosed(false);
      },
    });
  }
  items.push({
    label: "Delete decision",
    icon: <Trash2 />,
    danger: true,
    separated: true,
    onSelect: onDelete,
  });
  return (
    <DropdownMenu
      align="end"
      items={items}
      trigger={
        <Button variant="ghost" size="icon" aria-label="Decision actions">
          <MoreHorizontal />
        </Button>
      }
    />
  );
}
