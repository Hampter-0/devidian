// Formulas read like Add({estimate}, 2) or {dueDate} - {today}: functions, + - * /, numbers
// and {references} to task dates and number fields.

export type FormulaNode =
  | { kind: "number"; value: number }
  | { kind: "ref"; name: string }
  | { kind: "negate"; value: FormulaNode }
  | { kind: "op"; op: "+" | "-" | "*" | "/"; left: FormulaNode; right: FormulaNode }
  | { kind: "call"; name: string; args: FormulaNode[] };

export class FormulaError extends Error {}

type Token =
  | { kind: "number"; value: number }
  | { kind: "ref"; name: string }
  | { kind: "name"; name: string }
  | { kind: "symbol"; symbol: string };

const SYMBOLS = "+-*/(),";

function readWhile(text: string, start: number, test: (char: string) => boolean) {
  let end = start;
  while (end < text.length && test(text.charAt(end))) {
    end += 1;
  }
  return end;
}

function closingBrace(text: string, start: number) {
  const end = text.indexOf("}", start);
  if (end < 0) {
    throw new FormulaError("A { has no closing }");
  }
  return end;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  while (at < text.length) {
    const char = text.charAt(at);
    if (/\s/.test(char)) {
      at += 1;
      continue;
    }
    if (SYMBOLS.includes(char)) {
      tokens.push({ kind: "symbol", symbol: char });
      at += 1;
      continue;
    }
    if (char === "{") {
      const end = closingBrace(text, at);
      tokens.push({ kind: "ref", name: text.slice(at + 1, end).trim() });
      at = end + 1;
      continue;
    }
    if (/[0-9.]/.test(char)) {
      const end = readWhile(text, at, (next) => /[0-9.]/.test(next));
      tokens.push({ kind: "number", value: Number(text.slice(at, end)) });
      at = end;
      continue;
    }
    if (/[A-Za-z]/.test(char)) {
      const end = readWhile(text, at, (next) => /[A-Za-z]/.test(next));
      tokens.push({ kind: "name", name: text.slice(at, end) });
      at = end;
      continue;
    }
    throw new FormulaError(`Unexpected "${char}"`);
  }
  return tokens;
}

class Parser {
  private at = 0;

  constructor(private readonly tokens: Token[]) {}

  parse() {
    const node = this.sum();
    if (this.at < this.tokens.length) {
      throw new FormulaError("Something is left after the formula");
    }
    return node;
  }

  private peek(symbol: string) {
    const token = this.tokens[this.at];
    return token?.kind === "symbol" && token.symbol === symbol;
  }

  private expect(symbol: string) {
    if (!this.peek(symbol)) {
      throw new FormulaError(`Expected "${symbol}"`);
    }
    this.at += 1;
  }

  private takeOp<T extends "+" | "-" | "*" | "/">(ops: T[]): T | undefined {
    const token = this.tokens[this.at];
    const op = ops.find((item) => token?.kind === "symbol" && token.symbol === item);
    if (op) {
      this.at += 1;
    }
    return op;
  }

  private sum(): FormulaNode {
    let node = this.product();
    for (let op = this.takeOp(["+", "-"]); op; op = this.takeOp(["+", "-"])) {
      node = { kind: "op", op, left: node, right: this.product() };
    }
    return node;
  }

  private product(): FormulaNode {
    let node = this.factor();
    for (let op = this.takeOp(["*", "/"]); op; op = this.takeOp(["*", "/"])) {
      node = { kind: "op", op, left: node, right: this.factor() };
    }
    return node;
  }

  private factor(): FormulaNode {
    const token = this.tokens[this.at];
    if (!token) {
      throw new FormulaError("The formula ends too soon");
    }
    this.at += 1;
    if (token.kind === "number") {
      return { kind: "number", value: token.value };
    }
    if (token.kind === "ref") {
      return { kind: "ref", name: token.name };
    }
    if (token.kind === "name") {
      return { kind: "call", name: token.name, args: this.args() };
    }
    if (token.symbol === "-") {
      return { kind: "negate", value: this.factor() };
    }
    if (token.symbol === "(") {
      const node = this.sum();
      this.expect(")");
      return node;
    }
    throw new FormulaError(`Unexpected "${token.symbol}"`);
  }

  private args() {
    this.expect("(");
    const args: FormulaNode[] = [];
    if (this.peek(")")) {
      this.at += 1;
      return args;
    }
    args.push(this.sum());
    while (this.peek(",")) {
      this.at += 1;
      args.push(this.sum());
    }
    this.expect(")");
    return args;
  }
}

export function parseFormula(text: string): FormulaNode {
  return new Parser(tokenize(text)).parse();
}
