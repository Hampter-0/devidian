export interface Statement {
  line: number;
  text: string;
  // What stands between the braces behind it.
  body?: Statement[];
}

export interface Problem {
  line: number;
  text: string;
}

export type Props = Record<string, string>;

const CLOSES: Record<string, string> = { "[": "]", '"': '"' };
// What stands for a quoted character, and for one in brackets.
const BLANKS: Record<string, string> = { "[": "\u0001", '"': "\u0000" };

// The same text with everything between quotes and brackets blanked out, so that what is found in
// it is really there. A quote or bracket that never closes is an ordinary character.
export function masked(text: string) {
  let out = "";
  let at = 0;
  while (at < text.length) {
    const char = text.charAt(at);
    const end = closing(text, at, CLOSES[char]);
    if (end < 0) {
      out += char;
      at += 1;
    } else {
      out += (BLANKS[char] ?? "").repeat(end - at + 1);
      at = end + 1;
    }
  }
  return out;
}

function closing(text: string, from: number, close: string | undefined): number {
  if (!close) {
    return -1;
  }
  if (close === '"') {
    return text.indexOf('"', from + 1);
  }
  let quoted = false;
  for (let at = from + 1; at < text.length; at += 1) {
    const char = text.charAt(at);
    if (char === '"') {
      quoted = !quoted;
    }
    if (char === close && !quoted) {
      return at;
    }
  }
  return -1;
}

export interface Span {
  from: number;
  to: number;
}

export function spansBetween(text: string, separator: string): Span[] {
  const mask = masked(text);
  const spans: Span[] = [];
  let from = 0;
  for (let at = mask.indexOf(separator); at >= 0; at = mask.indexOf(separator, from)) {
    spans.push({ from, to: at });
    from = at + separator.length;
  }
  spans.push({ from, to: text.length });
  return spans;
}

export function splitAt(text: string, separator: string) {
  return spansBetween(text, separator).map(({ from, to }) => text.slice(from, to));
}

export function plain(text: string) {
  return text.trim().replace(/^"(.*)"$/s, "$1");
}

// Where the properties behind a name start and end. Without any that is one place.
export function propsSpan(text: string): Span {
  const mask = masked(text).trimEnd();
  let from = mask.length;
  while (mask.charAt(from - 1) === BLANKS["["]) {
    from -= 1;
  }
  return { from, to: mask.length };
}

// Names have their properties behind them: Name [color: blue, icon: user].
export function withProps(text: string): { name: string; props: Props } {
  const { from: start, to } = propsSpan(text);
  const last = text.slice(start, to);
  if (!last) {
    return { name: plain(text), props: {} };
  }
  const props: Props = {};
  for (const part of splitAt(last.slice(1, -1), ",")) {
    const [key = "", ...rest] = splitAt(part, ":");
    if (key.trim() && rest.length > 0) {
      props[key.trim().toLowerCase()] = plain(rest.join(":"));
    }
  }
  return { name: plain(text.slice(0, start)), props };
}

export function withoutComment(line: string) {
  const mask = masked(line);
  // Not the slashes of an address.
  const at = /(^|[^:])\/\//.exec(mask);
  if (!at) {
    return line;
  }
  return line.slice(0, at.index + (at[1]?.length ?? 0));
}

// Splits the code in statements, one on every line, and in blocks between braces.
export function readCode(code: string) {
  const root: Statement[] = [];
  const problems: Problem[] = [];
  const open: { body: Statement[]; line: number }[] = [];
  const put = (statement: Statement) => {
    (open.at(-1)?.body ?? root).push(statement);
  };

  function readPiece(piece: string, line: number, ending: string | undefined) {
    const text = piece.trim();
    if (ending === "{") {
      const body: Statement[] = [];
      put({ line, text, body });
      open.push({ body, line });
      return;
    }
    if (text) {
      put({ line, text });
    }
    if (ending === "}" && !open.pop()) {
      problems.push({ line, text: "There is a } too many" });
    }
  }

  code.split("\n").forEach((raw, index) => {
    const text = withoutComment(raw);
    const mask = masked(text);
    let from = 0;
    for (const { 0: brace, index: at } of mask.matchAll(/[{}]/g)) {
      readPiece(text.slice(from, at), index + 1, brace);
      from = at + 1;
    }
    readPiece(text.slice(from), index + 1, undefined);
  });
  for (const { line } of open) {
    problems.push({ line, text: "This { is never closed" });
  }
  return { statements: root, problems };
}
