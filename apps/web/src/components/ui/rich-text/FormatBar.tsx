import { useEditorState } from "@tiptap/react";
import {
  Bold,
  ChevronDown,
  Code,
  Highlighter,
  Italic,
  Link,
  MoreHorizontal,
  Plus,
  Redo2,
  Strikethrough,
  TextQuote,
  Type,
  Underline,
  Undo2,
} from "lucide-react";
import { DropdownMenu } from "../DropdownMenu.js";
import { Button } from "../Button.js";
import { FormatButton } from "./FormatButton.js";
import { LEVELS, moreItems, styleItems, styleName } from "./format-menus.js";
import type { RichTextState } from "./use-rich-text.js";

const LINE = <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;

const MARKS = [
  { name: "bold", label: "Bold", icon: <Bold /> },
  { name: "italic", label: "Italic", icon: <Italic /> },
  { name: "strike", label: "Strikethrough", icon: <Strikethrough /> },
  { name: "underline", label: "Underline", icon: <Underline /> },
  { name: "link", label: "Link", icon: <Link /> },
  { name: "highlight", label: "Highlight", icon: <Highlighter /> },
  { name: "code", label: "Code", icon: <Code /> },
];

// Styles for the selected words. The long version also inserts, undoes and redoes.
export function FormatBar({ state, long = false }: { state: RichTextState; long?: boolean }) {
  const { editor, setPanel } = state;
  const now = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      marks: MARKS.filter(({ name }) => current.isActive(name)).map(({ name }) => name),
      quote: current.isActive("blockquote"),
      table: current.isActive("table"),
      level: LEVELS.find((level) => current.isActive("heading", { level })) ?? 0,
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });

  function toggle(name: string) {
    if (name === "link") {
      setPanel("link");
      return;
    }
    editor.chain().focus().toggleMark(name).run();
  }

  function openMenu() {
    const { $from } = editor.state.selection;
    const atStart = $from.parentOffset === 0 || $from.nodeBefore?.text?.endsWith(" ");
    let typed = " /";
    if (atStart) {
      typed = "/";
    }
    editor.chain().focus().insertContent(typed).run();
  }

  return (
    <div role="toolbar" aria-label="Format" className="flex min-w-0 flex-wrap items-center">
      {long && (
        <>
          <FormatButton label="Insert" onClick={openMenu}>
            <Plus />
          </FormatButton>
          {LINE}
          <FormatButton
            label="Undo"
            disabled={!now.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 />
          </FormatButton>
          <FormatButton
            label="Redo"
            disabled={!now.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 />
          </FormatButton>
          {LINE}
        </>
      )}
      <DropdownMenu
        modal={false}
        items={styleItems(editor, now.level)}
        trigger={
          <Button
            variant="ghost"
            size="sm"
            aria-label="Text style"
            className="h-7 gap-1.5 px-1.5 text-xs"
          >
            <Type className="size-3.5!" />
            <span className="hidden w-24 text-left sm:block">{styleName(now.level)}</span>
            <ChevronDown className="size-3!" />
          </Button>
        }
      />
      {LINE}
      {MARKS.map(({ name, label, icon }) => (
        <FormatButton
          key={name}
          label={label}
          active={now.marks.includes(name)}
          onClick={() => {
            toggle(name);
          }}
        >
          {icon}
        </FormatButton>
      ))}
      <FormatButton
        label="Quote"
        active={now.quote}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <TextQuote />
      </FormatButton>
      <DropdownMenu
        modal={false}
        align="end"
        items={moreItems(editor, now.table)}
        trigger={
          <Button variant="ghost" size="icon" aria-label="More formatting" className="size-7">
            <MoreHorizontal />
          </Button>
        }
      />
    </div>
  );
}
