import { COMMENT_MAX, type Person } from "@devidian/shared";
import { ArrowUp, AtSign, Smile } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState, type KeyboardEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { EmojiPicker } from "../../../components/ui/EmojiPicker.js";
import { cn } from "../../../lib/cn.js";
import { useCommentBox } from "../use-comment-box.js";
import { MentionList } from "./MentionList.js";

interface CommentFormProps {
  label?: string;
  initial?: string;
  people: Person[];
  // Resolves with whether it was saved.
  onSave: (text: string) => Promise<boolean>;
  onDone?: () => void;
  // An existing comment gets Cancel and Save instead of the arrow.
  editing?: boolean;
}

const TOOL = "size-7 rounded-lg";

export function CommentForm(props: CommentFormProps) {
  const { label = "Comment", initial = "", people, onSave, onDone, editing = false } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  const box = useCommentBox(field, initial, people);
  const [busy, setBusy] = useState(false);
  const empty = box.text.trim() === "";

  async function save() {
    if (empty || busy) {
      return;
    }
    setBusy(true);
    const saved = await onSave(box.text.trim());
    setBusy(false);
    if (saved) {
      box.change("", 0);
      onDone?.();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (box.handleKey(event)) {
      return;
    }
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      void save();
    }
    if (event.key === "Escape" && onDone) {
      event.stopPropagation();
      onDone();
    }
  }

  return (
    <Popover.Root open={box.choices.length > 0}>
      <Popover.Anchor asChild>
        <form
          className="min-w-0 flex-1 cursor-text rounded-xl border border-text-muted/30 bg-panel transition-colors focus-within:border-text-muted hover:border-text-muted/60 focus-within:hover:border-text-muted"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              field.current?.focus();
            }
          }}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <textarea
            ref={field}
            aria-label={label}
            placeholder="Add a comment or mention a teammate with @"
            rows={1}
            maxLength={COMMENT_MAX}
            autoFocus={onDone !== undefined}
            value={box.text}
            onChange={(event) => {
              box.change(event.target.value, event.target.selectionStart);
            }}
            onSelect={(event) => {
              box.setCaret(event.currentTarget.selectionStart);
            }}
            onKeyDown={handleKeyDown}
            className="block max-h-60 min-h-14 w-full scroll-mb-16 resize-none bg-transparent px-4 pt-3 pb-2 text-sm/5.5 outline-none field-sizing-content placeholder:text-text-muted"
          />
          <div className="flex h-13 items-center gap-1 px-3">
            <EmojiPicker
              onPick={box.insert}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className={TOOL}
                  aria-label="Add emoji"
                  title="Emoji"
                >
                  <Smile />
                </Button>
              }
            />
            <Button
              variant="ghost"
              size="icon"
              className={TOOL}
              aria-label="Mention someone"
              title="Mention someone"
              onClick={box.startMention}
            >
              <AtSign />
            </Button>
            <span className="ml-auto" />
            {editing && (
              <>
                <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={onDone}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="h-7 text-xs" disabled={empty || busy}>
                  Save
                </Button>
              </>
            )}
            {!editing && (
              <button
                type="submit"
                aria-label={label}
                title={label}
                disabled={empty || busy}
                className={cn(
                  "flex size-7 items-center justify-center rounded-lg border border-border text-text-muted/60",
                  !empty && "cursor-pointer border-obsidian-500 bg-obsidian-500 text-white",
                )}
              >
                <ArrowUp className="size-4" />
              </button>
            )}
          </div>
        </form>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          className="z-50 w-72 rounded-lg border border-border bg-panel-raised shadow-xl shadow-black/40"
        >
          <MentionList people={box.choices} active={box.active} onPick={box.pick} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
