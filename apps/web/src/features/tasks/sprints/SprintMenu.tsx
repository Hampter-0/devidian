import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import type { SprintDialogKind } from "./SprintDialogs.js";

interface SprintMenuProps {
  name: string;
  onDialog: (kind: SprintDialogKind) => void;
}

export function SprintMenu({ name, onDialog }: SprintMenuProps) {
  return (
    <DropdownMenu
      align="end"
      items={[
        {
          label: "Edit sprint",
          icon: <Pencil />,
          onSelect: () => {
            onDialog("edit");
          },
        },
        {
          label: "Delete sprint",
          icon: <Trash2 />,
          danger: true,
          onSelect: () => {
            onDialog("delete");
          },
        },
      ]}
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${name}`}>
          <MoreHorizontal />
        </Button>
      }
    />
  );
}
