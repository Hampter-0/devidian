import type { CanvasIcon } from "@devidian/shared";
import { createElement } from "react";
import { icons, Shapes, type LucideIcon } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { logoAddress } from "./logos.js";

// Drawings from before every icon could be used go by these names.
const EARLIER: Partial<Record<CanvasIcon, string>> = {
  phone: "smartphone",
  browser: "app-window",
  storage: "hard-drive",
  function: "square-function",
  queue: "layers",
  api: "webhook",
  key: "key-round",
  chart: "chart-column",
  payment: "credit-card",
};

function kebab(name: string) {
  return name
    .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
    .replace(/([0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

const ALL = new Map<string, LucideIcon>(
  Object.entries(icons).map(([name, icon]) => [kebab(name), icon]),
);

export const ICON_NAMES = [...ALL.keys()].sort();

// The ones people look for most in a diagram, shown before anything is typed.
export const COMMON_ICONS = [
  "user",
  "users",
  "monitor",
  "smartphone",
  "app-window",
  "server",
  "database",
  "hard-drive",
  "cloud",
  "container",
  "square-function",
  "layers",
  "webhook",
  "network",
  "globe",
  "lock",
  "key-round",
  "shield-check",
  "mail",
  "bell",
  "clock",
  "calendar",
  "file-text",
  "folder",
  "settings",
  "chart-column",
  "credit-card",
  "shopping-cart",
  "message-square",
  "git-branch",
  "code",
  "terminal",
  "bug",
  "zap",
  "check",
  "x",
  "triangle-alert",
  "info",
  "house",
  "search",
];

export function CanvasIconView({ name, className }: { name: string; className?: string }) {
  const icon = ALL.get(EARLIER[name as CanvasIcon] ?? name);
  const logo = logoAddress(name);
  if (!icon && logo) {
    return (
      <img src={logo} alt="" draggable={false} className={cn("size-5 object-contain", className)} />
    );
  }
  return createElement(icon ?? Shapes, { "aria-hidden": true, className });
}
