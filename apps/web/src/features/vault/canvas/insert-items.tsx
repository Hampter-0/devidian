import { CANVAS_DEVICES } from "@devidian/shared";
import {
  AppWindow,
  Code,
  Image,
  Monitor,
  Shapes,
  Smartphone,
  Smile,
  SquareDashed,
  Table2,
  Tablet,
} from "lucide-react";
import type { ReactNode } from "react";
import { CanvasIconView, COMMON_ICONS, ICON_NAMES } from "./canvas-icons.js";
import { DEVICE_NAMES, SHAPE_NAMES, SHAPES } from "./canvas-names.js";
import { NEW_CODE, newDevice, newIcon, newShape, newTable, type NewNode } from "./new-items.js";
import { ShapePreview } from "./ShapePreview.js";

export interface InsertItem {
  id: string;
  label: string;
  icon: ReactNode;
  // What it puts on the canvas. The others ask for something first.
  make?: () => NewNode;
  action?: "figure" | "image";
}

export interface InsertCategory {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  items: InsertItem[];
}

const DEVICE_ICONS = {
  phone: <Smartphone />,
  tablet: <Tablet />,
  desktop: <Monitor />,
  browser: <AppWindow />,
};

const iconItem = (name: string): InsertItem => ({
  id: `icon:${name}`,
  label: name,
  icon: <CanvasIconView name={name} />,
  make: () => newIcon(name),
});

const REST = ICON_NAMES.filter((name) => !COMMON_ICONS.includes(name));

export const CATEGORIES: InsertCategory[] = [
  {
    id: "shapes",
    label: "Shape",
    description: "Everything to draw a diagram with",
    icon: <Shapes />,
    items: SHAPES.map((shape) => ({
      id: `shape:${shape}`,
      label: SHAPE_NAMES[shape],
      icon: <ShapePreview shape={shape} />,
      make: () => newShape({ shape }),
    })),
  },
  {
    id: "icons",
    label: "Icon",
    description: `${String(Math.floor(ICON_NAMES.length / 100) * 100)}+ icons`,
    icon: <Smile />,
    items: [...COMMON_ICONS, ...REST].map(iconItem),
  },
  {
    id: "devices",
    label: "Device frame",
    description: "Phone, tablet, desktop and browser",
    icon: <AppWindow />,
    items: CANVAS_DEVICES.map((device) => ({
      id: `device:${device}`,
      label: DEVICE_NAMES[device],
      icon: DEVICE_ICONS[device],
      make: () => newDevice(device),
    })),
  },
];

export const SINGLES: InsertItem[] = [
  { id: "figure", label: "Figure", icon: <SquareDashed />, action: "figure" },
  { id: "code", label: "Code block", icon: <Code />, make: () => NEW_CODE },
  { id: "image", label: "Image", icon: <Image />, action: "image" },
  { id: "table", label: "Table", icon: <Table2 />, make: newTable },
];

const SHOWN = 120;

const itemsOf = (category: string) => CATEGORIES.find(({ id }) => id === category)?.items ?? [];

export function findItems(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  // There are so many icons that everything else goes first.
  const all = [...SINGLES, ...itemsOf("shapes"), ...itemsOf("devices"), ...itemsOf("icons")];
  const found = all.filter(({ label }) => {
    const name = label.toLowerCase().replaceAll("-", " ");
    return words.every((word) => name.includes(word));
  });
  return found.slice(0, SHOWN);
}

// The first of them; typing finds the rest.
export const firstItems = (items: InsertItem[]) => items.slice(0, 2 * SHOWN);
