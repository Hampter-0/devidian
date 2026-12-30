import type { Person } from "@devidian/shared";
import { AtSign, ChartBarBig, Paperclip, SendHorizontal, Smile, Type } from "lucide-react";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DraftFileCards } from "../../../components/ui/files/DraftFileCards.js";
import { useFileDrop } from "../../../components/ui/files/use-file-drop.js";
import { FormatBar } from "../../../components/ui/rich-text/FormatBar.js";
import { FormatButton } from "../../../components/ui/rich-text/FormatButton.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { cn } from "../../../lib/cn.js";
import { useComposer, type ComposerOptions, type WrittenMessage } from "../use-composer.js";

interface MessageComposerProps {
  roomId: string;
  label: string;
  placeholder: string;
  people: Person[];
  initial?: string;
  autoFocus?: boolean;
  hasFiles?: boolean;
  onSave: (message: WrittenMessage) => Promise<boolean>;
  onText?: (text: string) => void;
  // Given for a message that is there already; it gets Cancel and Save.
  onCancel?: () => void;
  // The arrow up in an empty message.
  onEditLast?: () => void;
  // Left out where a poll can't go.
  onAskPoll?: () => void;
  children?: ReactNode;
}

// In a list or code Enter starts a new line; there Ctrl+Enter sends.
const NEW_LINES = ["listItem", "taskItem", "codeBlock"];

export function MessageComposer(props: MessageComposerProps) {
  const { roomId, label, placeholder, people, onSave, onText, onCancel } = props;
  const { onEditLast, onAskPoll } = props;
  const options: ComposerOptions = {
    roomId,
    label,
    placeholder,
    people,
    initial: props.initial ?? "",
    autoFocus: props.autoFocus ?? false,
    hasFiles: props.hasFiles ?? false,
    onSave,
  };
  const { state, files, tooLong, blocked, failed, save } = useComposer(options);
  const { editor, text, setPanel, pickFor } = state;
  const drop = useFileDrop(files.add);
  const [formatting, setFormatting] = useState(false);

  useEffect(() => {
    onText?.(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function handleKey(event: KeyboardEvent) {
    const always = event.ctrlKey || event.metaKey;
    const inLines = NEW_LINES.some((name) => editor.isActive(name));
    const sends = event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;
    if (sends && (always || !inLines)) {
      event.preventDefault();
      event.stopPropagation();
      void save();
    }
    if (event.key === "Escape" && onCancel) {
      event.stopPropagation();
      onCancel();
    }
    if (event.key === "ArrowUp" && editor.isEmpty && onEditLast) {
      event.preventDefault();
      onEditLast();
    }
  }

  return (
    <form
      {...drop.handlers}
      data-takes-files
      aria-label={label}
      className={cn(
        "min-w-0 flex-1 cursor-text rounded-xl border border-text-muted/30 bg-panel transition-colors focus-within:border-text-muted hover:border-text-muted/60 focus-within:hover:border-text-muted",
        drop.over && "border-obsidian-500 hover:border-obsidian-500",
      )}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          editor.commands.focus();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {formatting && (
        <div className="cursor-default px-3 pt-2">
          <FormatBar state={state} />
        </div>
      )}
      <RichTextField
        state={state}
        people={people}
        onKey={handleKey}
        className="max-h-60 overflow-y-auto [&_.rich-text]:min-h-10 [&_.rich-text]:px-4 [&_.rich-text]:pt-2.5 [&_.rich-text]:pb-1.5"
      />
      <DraftFileCards drafts={files} />
      <div className="flex h-11 items-center gap-1 px-3 pb-1">
        <FormatButton
          label="Formatting"
          active={formatting}
          onClick={() => {
            setFormatting(!formatting);
          }}
        >
          <Type />
        </FormatButton>
        <FormatButton
          label="Add files"
          onClick={() => {
            pickFor(false);
          }}
        >
          <Paperclip />
        </FormatButton>
        <FormatButton
          label="Add emoji"
          onClick={() => {
            setPanel("emoji");
          }}
        >
          <Smile />
        </FormatButton>
        <FormatButton
          label="Mention someone"
          onClick={() => editor.chain().focus().insertContent("@").run()}
        >
          <AtSign />
        </FormatButton>
        {onAskPoll && (
          <FormatButton label="Add poll" onClick={onAskPoll}>
            <ChartBarBig />
          </FormatButton>
        )}
        <span className="ml-auto" />
        {tooLong && <span className="text-xs text-danger">Too long</span>}
        {failed && !tooLong && (
          <span role="alert" className="text-xs text-danger">
            Not sent. Try again.
          </span>
        )}
        {onCancel && (
          <>
            <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" size="sm" className="h-7 text-xs" disabled={blocked}>
              Save
            </Button>
          </>
        )}
        {!onCancel && (
          <button
            type="submit"
            aria-label="Send"
            title="Send"
            disabled={blocked}
            className={cn(
              "flex size-7 items-center justify-center rounded-lg border border-border text-text-muted/60",
              !blocked && "cursor-pointer border-obsidian-500 bg-obsidian-500 text-on-accent",
            )}
          >
            <SendHorizontal className="size-4" />
          </button>
        )}
      </div>
    </form>
  );
}
