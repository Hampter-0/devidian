import type { ProjectRole } from "@devidian/shared";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ColorChip } from "../../../components/ui/ColorChip.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { DeleteRoleDialog } from "./DeleteRoleDialog.js";
import { RoleDialog } from "./RoleDialog.js";

export function RoleRow({ role, canManage }: { role: ProjectRole; canManage: boolean }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();

  function close() {
    setDialog(undefined);
  }

  return (
    <li className="flex min-h-13 items-center justify-between gap-3 px-4 py-2">
      <ColorChip name={role.name} color={role.color} />
      {canManage && (
        <DropdownMenu
          align="end"
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Actions for ${role.name}`}>
              <Ellipsis />
            </Button>
          }
          items={[
            {
              label: "Edit",
              icon: <Pencil />,
              onSelect: () => {
                setDialog("edit");
              },
            },
            {
              label: "Delete role",
              icon: <Trash2 />,
              danger: true,
              onSelect: () => {
                setDialog("delete");
              },
            },
          ]}
        />
      )}
      {dialog === "edit" && <RoleDialog role={role} onClose={close} />}
      {dialog === "delete" && <DeleteRoleDialog role={role} onClose={close} />}
    </li>
  );
}
