import { CircleHelp } from "lucide-react";
import { Dialog } from "../../../components/ui/Dialog.js";
import { shortcutGroups } from "./canvas-shortcuts.js";
import { CanvasButton } from "./CanvasButton.js";

export function ShortcutsDialog() {
  return (
    <Dialog
      title="Keyboard shortcuts"
      className="max-w-3xl"
      trigger={
        <CanvasButton
          label="Keyboard shortcuts"
          className="rounded-full border border-border bg-panel pointer-coarse:hidden"
        >
          <CircleHelp />
        </CanvasButton>
      }
    >
      <div className="gap-8 text-sm sm:columns-2">
        {shortcutGroups().map(({ title, shortcuts }) => (
          <section key={title} className="mb-5 break-inside-avoid">
            <h3 className="mb-1 font-semibold">{title}</h3>
            <dl>
              {shortcuts.map(({ label, keys }) => (
                <div key={label} className="flex justify-between gap-4 py-1">
                  <dt className="text-text-muted">{label}</dt>
                  <dd>
                    <kbd className="font-sans text-xs">{keys}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
