import { useEffect, useState } from "react";
import { cn } from "../../lib/cn.js";
import { EMOJI_GROUPS, loadEmoji, searchEmoji, type Emoji } from "../../lib/emoji.js";
import { Input } from "./Input.js";

// Every emoji, by group or by name.
export function EmojiChoices({ onPick }: { onPick: (emoji: string) => void }) {
  const [all, setAll] = useState<Emoji[]>([]);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(0);

  useEffect(() => {
    let active = true;
    void loadEmoji().then((list) => {
      if (active) {
        setAll(list);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  let shown = all.filter((emoji) => emoji.group === group);
  if (query.trim()) {
    shown = searchEmoji(all, query);
  }
  return (
    <>
      <div className="flex border-b border-border px-2 pt-2">
        {EMOJI_GROUPS.map(({ id, name, icon }) => (
          <button
            key={id}
            type="button"
            aria-label={name}
            aria-pressed={group === id && !query}
            title={name}
            onClick={() => {
              setGroup(id);
              setQuery("");
            }}
            className={cn(
              "flex h-8 flex-1 cursor-pointer items-center justify-center border-b-2 border-transparent text-base opacity-60 hover:opacity-100",
              group === id && !query && "border-obsidian-500 opacity-100",
            )}
          >
            {icon}
          </button>
        ))}
      </div>
      <div className="p-2">
        <Input
          aria-label="Search emoji"
          placeholder="Search"
          className="h-8"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
      </div>
      <div className="grid h-56 auto-rows-10 grid-cols-7 overflow-y-auto px-2 pb-2">
        {shown.map(({ unicode, label }) => (
          <button
            key={unicode}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => {
              onPick(unicode);
            }}
            className="flex cursor-pointer items-center justify-center rounded-lg text-xl hover:bg-border/70"
          >
            {unicode}
          </button>
        ))}
      </div>
    </>
  );
}
