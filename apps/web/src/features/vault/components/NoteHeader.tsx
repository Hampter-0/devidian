import { allows, type ShareLevel } from "@devidian/shared";
import { ArrowLeft, Eye, MoreHorizontal, UserPlus, Waypoints } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { FormatBar } from "../../../components/ui/rich-text/FormatBar.js";
import type { RichTextState } from "../../../components/ui/rich-text/use-rich-text.js";
import { itemMenu } from "../item-menu.js";
import type { SaveState } from "../note-saver.js";
import { canShare } from "../rights.js";
import { subjectOf } from "../share.api.js";
import { insertItems } from "../template-menu.js";
import { useVaultContext } from "../vault-context.js";
import type { TreeItem } from "../vault-tree.js";
import { SaveStatus } from "./SaveStatus.js";

interface NoteHeaderProps {
  item: TreeItem;
  level: ShareLevel;
  text: RichTextState;
  saveState: SaveState;
  onRetry: () => void;
  onInsert: (templateId: string) => void;
  onClose: () => void;
}

function readingLabel(level: ShareLevel) {
  if (level === "commenter") {
    return "You can read and comment";
  }
  return "You can only read this";
}

export function NoteHeader(props: NoteHeaderProps) {
  const { item, level, text, saveState, onRetry, onInsert, onClose } = props;
  const context = useVaultContext();
  const editable = allows(level, "editor");
  const items = itemMenu(context, item);
  items.unshift({
    label: "Show in graph",
    icon: <Waypoints />,
    onSelect: () => void context.showGraph(item.id),
  });
  if (editable) {
    items.unshift(...insertItems(context, item.id, onInsert));
  }
  return (
    <div className="flex min-h-12 items-center gap-1 border-b border-border px-3 py-1.5">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Back to the notes"
        className="size-8 md:hidden"
        onClick={onClose}
      >
        <ArrowLeft />
      </Button>
      {editable && <FormatBar state={text} long />}
      {!editable && (
        <span className="flex items-center gap-1.5 px-1 text-xs text-text-muted">
          <Eye className="size-3.5" />
          {readingLabel(level)}
        </span>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">
        {editable && <SaveStatus state={saveState} onRetry={onRetry} />}
        {canShare(context.vault) && (
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Share note"
            title="Share note"
            onClick={() => {
              context.setSharing(subjectOf(item));
            }}
          >
            <UserPlus />
          </Button>
        )}
        <DropdownMenu
          align="end"
          items={items}
          trigger={
            <Button variant="ghost" size="icon" className="size-8" aria-label="Note actions">
              <MoreHorizontal />
            </Button>
          }
        />
      </div>
    </div>
  );
}
