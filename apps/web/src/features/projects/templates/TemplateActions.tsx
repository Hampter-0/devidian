import type { ProjectTemplate } from "@devidian/shared";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { DeleteTemplateDialog } from "./DeleteTemplateDialog.js";
import { EditTemplateDialog } from "./EditTemplateDialog.js";

export function TemplateActions({ template }: { template: ProjectTemplate }) {
  const [dialog, setDialog] = useState<"edit" | "delete">();

  function closeWhen(open: boolean) {
    if (!open) {
      setDialog(undefined);
    }
  }

  return (
    <>
      <DropdownMenu
        align="end"
        items={[
          {
            label: "Edit",
            icon: <Pencil />,
            onSelect: () => {
              setDialog("edit");
            },
          },
          {
            label: "Delete template",
            icon: <Trash2 />,
            danger: true,
            onSelect: () => {
              setDialog("delete");
            },
          },
        ]}
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${template.name}`}>
            <Ellipsis />
          </Button>
        }
      />
      <EditTemplateDialog template={template} open={dialog === "edit"} onOpenChange={closeWhen} />
      <DeleteTemplateDialog
        template={template}
        open={dialog === "delete"}
        onOpenChange={closeWhen}
      />
    </>
  );
}
