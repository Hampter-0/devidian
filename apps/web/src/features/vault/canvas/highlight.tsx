import type { CanvasLanguage } from "@devidian/shared";
import type { RootContent } from "hast";
import { common, createLowlight } from "lowlight";
import type { ReactNode } from "react";

const lowlight = createLowlight(common);

const TONES: [string, string][] = [
  ["comment", "text-text-muted italic"],
  ["quote", "text-text-muted italic"],
  ["string", "text-success"],
  ["regexp", "text-success"],
  ["number", "text-warning"],
  ["literal", "text-warning"],
  ["keyword", "text-obsidian-300"],
  ["built_in", "text-[#67c8ff]"],
  ["type", "text-[#67c8ff]"],
  ["title", "text-[#8fb8ff]"],
  ["attr", "text-[#8fb8ff]"],
  ["attribute", "text-[#8fb8ff]"],
  ["name", "text-obsidian-300"],
  ["tag", "text-text-muted"],
  ["deletion", "text-danger"],
  ["addition", "text-success"],
];

function toneOf(classes: unknown) {
  const names = [classes].flat().map(String);
  return TONES.find(([kind]) => names.includes(`hljs-${kind}`))?.[1];
}

function render(nodes: RootContent[]): ReactNode[] {
  return nodes.map((node, index) => {
    if (node.type === "text") {
      return node.value;
    }
    if (node.type !== "element") {
      return null;
    }
    return (
      <span key={index} className={toneOf(node.properties.className)}>
        {render(node.children)}
      </span>
    );
  });
}

export function highlighted(text: string, language: CanvasLanguage | null): ReactNode {
  if (language === "plain") {
    return text;
  }
  if (!language) {
    return render(lowlight.highlightAuto(text).children);
  }
  return render(lowlight.highlight(language, text).children);
}
