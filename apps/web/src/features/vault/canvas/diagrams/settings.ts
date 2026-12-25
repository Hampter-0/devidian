import type { CanvasDiagram } from "@devidian/shared";
import { masked, plain, type Problem, type Statement } from "./read-code.js";

// What can be chosen for a whole diagram, with what it is without a choice first.
export const CHOICES = {
  direction: ["down", "right", "up", "left"],
  colorMode: ["pastel", "bold", "outline"],
  styleMode: ["shadow", "plain", "watercolor"],
  typeface: ["clean", "rough", "mono"],
  textSize: ["small", "medium", "large"],
  wrap: ["on", "off"],
  connectorStyle: ["elbow", "straight", "arc"],
  notation: ["chen", "crows-foot"],
  autoNumber: ["off", "on", "nested"],
  layout: ["compact", "sequential"],
} as const;

export type Setting = keyof typeof CHOICES;
export type Settings = { title: string } & { [K in Setting]: (typeof CHOICES)[K][number] };

const LOOKS: Setting[] = ["colorMode", "styleMode", "typeface", "textSize"];

export const SETTINGS_OF: Record<CanvasDiagram, Setting[]> = {
  flow: ["direction", "wrap", "connectorStyle", ...LOOKS],
  architecture: ["direction", "wrap", "connectorStyle", ...LOOKS],
  entities: ["notation", ...LOOKS],
  sequence: ["autoNumber", ...LOOKS],
  process: ["direction", "layout", ...LOOKS],
};

export function defaultsOf(diagram: CanvasDiagram): Settings {
  let direction: Settings["direction"] = "right";
  if (diagram === "flow") {
    direction = "down";
  }
  return {
    title: "",
    direction,
    colorMode: "pastel",
    styleMode: "shadow",
    typeface: "clean",
    textSize: "small",
    wrap: "on",
    connectorStyle: "elbow",
    notation: "chen",
    autoNumber: "off",
    layout: "compact",
  };
}

const settingNamed = (diagram: CanvasDiagram, word: string) =>
  SETTINGS_OF[diagram].find((name) => name.toLowerCase() === word.toLowerCase());

// Takes a statement like "direction right" and says whether it was one.
export function readSetting(
  { text, line, body }: Statement,
  diagram: CanvasDiagram,
  settings: Settings,
  problems: Problem[],
) {
  const mask = masked(text);
  const word = /^[a-z]+(?=\s|$)/i.exec(mask)?.[0] ?? "";
  if (!word || body) {
    return false;
  }
  const value = plain(text.slice(word.length));
  if (word.toLowerCase() === "title") {
    settings.title = value;
    return true;
  }
  const name = settingNamed(diagram, word);
  if (!name) {
    return false;
  }
  const choices: readonly string[] = CHOICES[name];
  const choice = choices.find((known) => known === value.toLowerCase());
  if (!choice) {
    problems.push({ line, text: `${name} can be ${choices.join(", ")}` });
    return true;
  }
  Object.assign(settings, { [name]: choice });
  return true;
}

// The code with one setting changed. Without a value its line goes away.
export function withSetting(code: string, name: Setting | "title", value: string | undefined) {
  const lines = code.split("\n");
  const at = lines.findIndex((line) => new RegExp(`^\\s*${name}(\\s|$)`, "i").test(line));
  if (!value) {
    return lines.filter((_line, index) => index !== at).join("\n");
  }
  const line = `${name} ${value}`;
  if (at >= 0) {
    return lines.toSpliced(at, 1, line).join("\n");
  }
  // The title stays on top.
  const after = Number(name !== "title" && /^\s*title\s/i.test(lines[0] ?? ""));
  return lines.toSpliced(after, 0, line).join("\n");
}
