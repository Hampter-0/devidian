import { CANVAS_CODE_MAX } from "@devidian/shared";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { cn } from "../../../../lib/cn.js";
import { coloredLine } from "./colored-code.js";

const LETTERS = "font-mono text-[13px] leading-5 whitespace-pre";
// The height of a line, as in the class above.
const LINE = 20;

interface CodeFieldProps {
  value: string;
  // The lines that something is wrong with.
  wrong: Set<number>;
  // The line of what is selected on the canvas.
  marked: number | undefined;
  onChange: (value: string) => void;
  onLeave: () => void;
}

// A field over the same words in colour, so typing works like in any other field.
export function CodeField({ value, wrong, marked, onChange, onLeave }: CodeFieldProps) {
  const lines = value.split("\n");
  const field = useRef<HTMLTextAreaElement>(null);
  const problems = wrong.size;

  // The panel scrolls and not the field, so the line that is being typed on is kept in sight here.
  useEffect(() => {
    const element = field.current;
    const scroller = element?.closest("[data-scroller]");
    if (!element || !scroller || document.activeElement !== element) {
      return;
    }
    const before = element.value.slice(0, element.selectionStart).split("\n").length;
    const [top, bottom] = [before * LINE - LINE, before * LINE + 2 * LINE];
    if (top < scroller.scrollTop) {
      scroller.scrollTop = top;
    }
    if (bottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = bottom - scroller.clientHeight;
    }
  }, [value, problems]);

  useEffect(() => {
    const scroller = field.current?.closest("[data-scroller]");
    if (scroller && marked !== undefined) {
      scroller.scrollTop = Math.max(0, marked * LINE - scroller.clientHeight / 2);
    }
  }, [marked]);

  function insert(into: HTMLTextAreaElement, text: string) {
    into.setRangeText(text, into.selectionStart, into.selectionEnd, "end");
    onChange(into.value);
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    event.stopPropagation();
    const { currentTarget } = event;
    if (event.key === "Escape") {
      event.preventDefault();
      onLeave();
    }
    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      insert(currentTarget, "  ");
    }
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const line = value.slice(0, currentTarget.selectionStart).split("\n").at(-1) ?? "";
      let indent = /^\s*/.exec(line)?.[0] ?? "";
      if (line.trimEnd().endsWith("{")) {
        indent += "  ";
      }
      insert(currentTarget, `\n${indent}`);
    }
  }

  return (
    <div className="flex min-h-full w-max min-w-full">
      <ol
        aria-hidden
        className={cn(
          LETTERS,
          "sticky left-0 z-1 shrink-0 bg-panel py-3 pr-3 pl-4 text-right text-text-muted/60 select-none",
        )}
      >
        {lines.map((_line, index) => (
          <li key={index} className={cn(wrong.has(index + 1) && "font-semibold text-danger")}>
            {index + 1}
          </li>
        ))}
      </ol>
      <div className="relative flex-1">
        <pre aria-hidden className={cn(LETTERS, "py-3 pr-6")}>
          {lines.map((line, index) => (
            <span
              key={index}
              className={cn(
                "block min-h-5",
                marked === index + 1 && "-mx-1 rounded-sm bg-obsidian-500/25 px-1",
                wrong.has(index + 1) &&
                  "underline decoration-danger decoration-wavy underline-offset-4",
              )}
            >
              {coloredLine(line)}
            </span>
          ))}
        </pre>
        <textarea
          ref={field}
          autoFocus
          aria-label="Code of the diagram"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          value={value}
          maxLength={CANVAS_CODE_MAX}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={handleKey}
          className={cn(
            LETTERS,
            "absolute inset-0 size-full resize-none overflow-hidden bg-transparent py-3 text-transparent caret-white outline-none",
          )}
        />
      </div>
    </div>
  );
}
