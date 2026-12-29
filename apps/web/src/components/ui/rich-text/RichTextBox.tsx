import type { Person } from "@devidian/shared";
import { useEffect, useEffectEvent } from "react";
import { RichTextField } from "./RichTextField.js";
import { useRichText } from "./use-rich-text.js";

interface RichTextBoxProps {
  label: string;
  placeholder: string;
  initial: string;
  people: Person[];
  onText: (text: string) => void;
}

// A field in a form for formatted text.
export function RichTextBox({ label, placeholder, initial, people, onText }: RichTextBoxProps) {
  const state = useRichText({ label, placeholder, initial, people });
  const tell = useEffectEvent(onText);
  useEffect(() => {
    tell(state.text);
  }, [state.text]);
  return (
    <div className="space-y-2">
      <span aria-hidden className="block text-sm font-medium">
        {label}
      </span>
      <RichTextField
        state={state}
        people={people}
        className="max-h-60 cursor-text overflow-y-auto rounded-lg border border-border bg-panel-raised focus-within:border-obsidian-500 focus-within:ring-3 focus-within:ring-obsidian-500/20 [&_.rich-text]:min-h-20 [&_.rich-text]:px-3.5 [&_.rich-text]:py-2.5 [&_.rich-text]:text-sm"
      />
    </div>
  );
}
