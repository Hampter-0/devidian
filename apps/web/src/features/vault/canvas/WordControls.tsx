import type { CanvasAlign, CanvasFont, CanvasTextSize } from "@devidian/shared";
import { Type } from "lucide-react";
import { BarPopover } from "./BarPopover.js";
import { sizeName } from "./canvas-text.js";
import { FontChoices } from "./FontChoices.js";
import { SizeChoices } from "./SizeChoices.js";

interface Words {
  textSize?: CanvasTextSize;
  font?: CanvasFont;
  align?: CanvasAlign;
}

interface WordControlsProps {
  words: Words;
  // Whether there is a choice of letters, and of which side the words are on.
  fonts?: boolean;
  aligns?: boolean;
  onChange: (changes: { textSize?: number; font?: CanvasFont; align?: CanvasAlign }) => void;
}

export function WordControls({ words, fonts, aligns, onChange }: WordControlsProps) {
  let onAlign: ((align: CanvasAlign) => void) | undefined;
  if (aligns) {
    onAlign = (align) => {
      onChange({ align });
    };
  }
  return (
    <>
      <BarPopover label="Text size" icon={<span>{sizeName(words.textSize)}</span>}>
        <SizeChoices
          size={words.textSize}
          onPick={(textSize) => {
            onChange({ textSize });
          }}
        />
      </BarPopover>
      {fonts && (
        <BarPopover label="Letters" icon={<Type />}>
          <FontChoices
            font={words.font ?? "clean"}
            align={words.align}
            onAlign={onAlign}
            onFont={(font) => {
              onChange({ font });
            }}
          />
        </BarPopover>
      )}
    </>
  );
}
