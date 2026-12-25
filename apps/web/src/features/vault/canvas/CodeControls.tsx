import { CANVAS_LANGUAGES, type CanvasNode } from "@devidian/shared";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { LANGUAGE_NAMES } from "./canvas-names.js";
import { CanvasButton } from "./CanvasButton.js";

type Code = Extract<CanvasNode, { kind: "code" }>;

interface CodeControlsProps {
  item: Code;
  onPick: (language: Code["language"]) => void;
}

const nameOf = (language: Code["language"]) => {
  if (language === null) {
    return "Auto detect";
  }
  return LANGUAGE_NAMES[language];
};

export function CodeControls({ item, onPick }: CodeControlsProps) {
  return (
    <DropdownMenu
      side="top"
      items={[null, ...CANVAS_LANGUAGES].map((language) => ({
        id: language ?? "auto",
        label: nameOf(language),
        checked: language === item.language,
        onSelect: () => {
          onPick(language);
        },
      }))}
      trigger={
        <CanvasButton label="Language" className="w-auto px-2.5 text-sm">
          {nameOf(item.language)}
        </CanvasButton>
      }
    />
  );
}
