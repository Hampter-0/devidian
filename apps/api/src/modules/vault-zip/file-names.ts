const LONGEST = 120;
// Names Windows keeps for itself.
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

// A name every kind of computer can save a file under.
export function safeName(text: string) {
  const name = text
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, "-")
    .replace(/\s+/g, " ")
    .slice(0, LONGEST)
    .replace(/^[.\s]+|[.\s]+$/g, "");
  if (name === "" || RESERVED.test(name)) {
    return `_${name}`;
  }
  return name;
}

// Gives a name that wasn't given before, with a number before the extension when it was.
export function nameGiver() {
  const taken = new Set<string>();
  return (name: string, extension = "") => {
    let free = name;
    for (let number = 2; taken.has(`${free}${extension}`.toLowerCase()); number += 1) {
      free = `${name} ${String(number)}`;
    }
    taken.add(`${free}${extension}`.toLowerCase());
    return `${free}${extension}`;
  };
}

export function splitExtension(name: string): [string, string] {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) {
    return [name, ""];
  }
  return [name.slice(0, dot), name.slice(dot)];
}
