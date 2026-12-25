import type { ReactNode } from "react";

// Every piece of a line of code that has a colour of its own; what is left has none.
const PIECES =
  /(?<comment>(?:^|(?<=[^:]))\/\/.*$)|(?<string>"[^"]*")|(?<setting>^\s*(?:title|direction|colorMode|styleMode|typeface|textSize|wrap|connectorStyle|notation|autoNumber|layout|legend|order|activate|deactivate|loop|alt|else|opt|par|and|break)(?=\s|$))|(?<key>[a-z]+(?=\s*:[^\]]*\]))|(?<line><-->|<--|-->|<>|[<>]|(?<=\s)--?(?=\s))|(?<mark>[[\]{},:])/gi;

const TONES: Record<string, string> = {
  comment: "text-text-muted italic",
  string: "text-success",
  setting: "text-obsidian-300",
  key: "text-[#67c8ff]",
  line: "text-warning",
  mark: "text-text-muted",
};

export function coloredLine(line: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let from = 0;
  for (const match of line.matchAll(PIECES)) {
    const [text] = match;
    const kind = Object.keys(TONES).find((name) => match.groups?.[name]) ?? "";
    parts.push(
      line.slice(from, match.index),
      <span key={match.index} className={TONES[kind]}>
        {text}
      </span>,
    );
    from = match.index + text.length;
  }
  parts.push(line.slice(from));
  return parts;
}
