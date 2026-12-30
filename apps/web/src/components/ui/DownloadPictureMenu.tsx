import { Download } from "lucide-react";
import type { PictureType } from "../../lib/pictures/picture-file.js";
import { Button } from "./Button.js";
import { DropdownMenu } from "./DropdownMenu.js";
import { showProblem } from "./toasts.js";

const TYPES: { type: PictureType; label: string }[] = [
  { type: "png", label: "Download as PNG" },
  { type: "svg", label: "Download as SVG" },
  { type: "pdf", label: "Download as PDF" },
];

interface DownloadPictureMenuProps {
  // Says what it downloads, such as "Download the graph".
  label: string;
  onSave: (type: PictureType) => Promise<void>;
}

export function DownloadPictureMenu({ label, onSave }: DownloadPictureMenuProps) {
  async function save(type: PictureType) {
    try {
      await onSave(type);
    } catch {
      showProblem("Could not make the picture. Try again.");
    }
  }

  return (
    <DropdownMenu
      align="end"
      items={TYPES.map(({ type, label: name }) => ({
        label: name,
        onSelect: () => void save(type),
      }))}
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label={label} title={label}>
          <Download />
        </Button>
      }
    />
  );
}
