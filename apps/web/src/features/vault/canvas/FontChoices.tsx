import { CANVAS_FONTS, type CanvasAlign, type CanvasFont } from "@devidian/shared";
import { TextAlignCenter, TextAlignEnd, TextAlignStart } from "lucide-react";
import { CanvasButton } from "./CanvasButton.js";
import { FONT_NAMES, textStyle } from "./canvas-text.js";

const ALIGNS = [
  { align: "left", label: "Left", icon: <TextAlignStart /> },
  { align: "center", label: "Centre", icon: <TextAlignCenter /> },
  { align: "right", label: "Right", icon: <TextAlignEnd /> },
] as const;

interface FontChoicesProps {
  font: CanvasFont;
  onFont: (font: CanvasFont) => void;
  // Left out for words that are always in the middle.
  align?: CanvasAlign;
  onAlign?: (align: CanvasAlign) => void;
}

export function FontChoices({ font, align, onFont, onAlign }: FontChoicesProps) {
  return (
    <>
      {CANVAS_FONTS.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={choice === font}
          style={textStyle({ font: choice })}
          className="block w-32 cursor-pointer rounded px-2 py-1.5 hover:bg-border/70 aria-pressed:bg-obsidian-500 aria-pressed:text-on-accent"
          onClick={() => {
            onFont(choice);
          }}
        >
          <span className="block text-left">{FONT_NAMES[choice]}</span>
        </button>
      ))}
      {onAlign && (
        <div role="group" aria-label="Alignment" className="mt-1 flex border-t border-border pt-1">
          {ALIGNS.map((choice) => (
            <CanvasButton
              key={choice.align}
              label={choice.label}
              aria-pressed={choice.align === align}
              onClick={() => {
                onAlign(choice.align);
              }}
            >
              {choice.icon}
            </CanvasButton>
          ))}
        </div>
      )}
    </>
  );
}
