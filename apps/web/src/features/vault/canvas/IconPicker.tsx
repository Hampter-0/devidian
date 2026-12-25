import { useState } from "react";
import { Input } from "../../../components/ui/Input.js";
import { CanvasIconView, COMMON_ICONS, ICON_NAMES } from "./canvas-icons.js";
import { LOGO_NAMES, withoutPrefix } from "./logos.js";

const SHOWN = 60;

const isExact = (name: string, words: string) => withoutPrefix(name) === words;

interface IconPickerProps {
  icon: string | null;
  // Null for none.
  onPick: (icon: string | null) => void;
}

export function IconPicker({ icon, onPick }: IconPickerProps) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().replaceAll(" ", "-");
  let names = COMMON_ICONS;
  if (words) {
    names = [...ICON_NAMES, ...LOGO_NAMES]
      .filter((name) => name.includes(words))
      .sort((a, b) => Number(isExact(b, words)) - Number(isExact(a, words)))
      .slice(0, SHOWN);
  }
  return (
    <div className="flex w-64 flex-col gap-2">
      <Input
        aria-label="Search icons"
        placeholder="Search icons"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
      />
      <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto">
        <button
          type="button"
          aria-label="No icon"
          aria-pressed={icon === null}
          className="h-9 cursor-pointer rounded-md text-xs hover:bg-border/70 aria-pressed:bg-border/70"
          onClick={() => {
            onPick(null);
          }}
        >
          None
        </button>
        {names.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            title={name}
            aria-pressed={name === icon}
            className="grid h-9 cursor-pointer place-items-center rounded-md hover:bg-border/70 aria-pressed:bg-border/70"
            onClick={() => {
              onPick(name);
            }}
          >
            <CanvasIconView name={name} className="size-5" />
          </button>
        ))}
      </div>
    </div>
  );
}
