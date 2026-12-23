import type { Attachment } from "@devidian/shared";
import { Download, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { downloadLink } from "../../../lib/file-links.js";
import { useTaskFiles } from "./use-task-files.js";

function download({ id, name }: Attachment) {
  const link = document.createElement("a");
  link.href = downloadLink(id);
  link.download = name;
  link.click();
}

export function FileMenu({ file, className }: { file: Attachment; className?: string }) {
  const { canDelete, askDelete } = useTaskFiles();
  const items: DropdownMenuItem[] = [
    {
      label: "Download attachment",
      icon: <Download />,
      onSelect: () => {
        download(file);
      },
    },
  ];
  if (canDelete(file)) {
    items.push({
      label: "Delete attachment",
      icon: <Trash2 />,
      danger: true,
      onSelect: () => {
        askDelete(file);
      },
    });
  }
  return (
    <DropdownMenu
      align="end"
      items={items}
      trigger={
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Options for ${file.name}`}
          className={className}
        >
          <MoreHorizontal />
        </Button>
      }
    />
  );
}
