import { FORMULA_FUNCTIONS } from "@devidian/shared";
import { Sigma, Type } from "lucide-react";
import { useRef } from "react";
import { namedExpression, refExpression, type FormulaInput } from "./formula-inputs.js";

interface AdvancedFormulaProps {
  expression: string;
  inputs: FormulaInput[];
  onChange: (expression: string) => void;
}

const CHIP =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-border/70 [&_svg]:size-3.5 [&_svg]:text-text-muted";

// A text editor for any formula, with the functions and inputs to click into it.
export function AdvancedFormula({ expression, inputs, onChange }: AdvancedFormulaProps) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const shown = namedExpression(expression, inputs);

  function change(text: string) {
    onChange(refExpression(text, inputs));
  }

  function insert(text: string) {
    const area = editor.current;
    const start = area?.selectionStart ?? shown.length;
    const end = area?.selectionEnd ?? shown.length;
    change(shown.slice(0, start) + text + shown.slice(end));
    area?.focus();
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <textarea
        ref={editor}
        aria-label="Formula"
        value={shown}
        rows={3}
        placeholder="Start typing a function or field…"
        className="w-full resize-none bg-transparent p-3 font-mono text-sm outline-none placeholder:text-text-muted/70"
        onChange={(event) => {
          change(event.target.value);
        }}
      />
      <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto border-t border-border p-2">
        <ul aria-label="Functions">
          {FORMULA_FUNCTIONS.map((name) => (
            <li key={name}>
              <button
                type="button"
                className={CHIP}
                onClick={() => {
                  insert(`${name}(`);
                }}
              >
                <Sigma />
                {name}
              </button>
            </li>
          ))}
        </ul>
        <ul aria-label="Inputs">
          {inputs.map(({ ref, label }) => (
            <li key={ref}>
              <button
                type="button"
                className={CHIP}
                onClick={() => {
                  insert(`{${label}}`);
                }}
              >
                <Type />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
