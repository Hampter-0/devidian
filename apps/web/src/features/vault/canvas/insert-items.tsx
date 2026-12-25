import { CANVAS_DEVICES, CANVAS_DIAGRAMS } from "@devidian/shared";
import {
  AppWindow,
  Boxes,
  ChartNetwork,
  Code,
  CodeXml,
  DatabaseZap,
  Image,
  LayoutTemplate,
  ListOrdered,
  Monitor,
  Rows3,
  Shapes,
  Smartphone,
  Smile,
  SquareDashed,
  Table2,
  Tablet,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { CanvasIconView, COMMON_ICONS, ICON_NAMES } from "./canvas-icons.js";
import { DEVICE_NAMES, SHAPE_NAMES, SHAPES } from "./canvas-names.js";
import { EXAMPLES } from "./diagrams/examples.js";
import { DIAGRAM_NAMES } from "./diagrams/names.js";
import { STARTERS } from "./diagrams/starters.js";
import { LOGO_NAMES, withoutPrefix } from "./logos.js";
import {
  NEW_CODE,
  newDevice,
  newDiagram,
  newIcon,
  newShape,
  newTable,
  type NewNode,
} from "./new-items.js";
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

const DIAGRAM_ICONS = {
  flow: <Workflow />,
  architecture: <ChartNetwork />,
  entities: <DatabaseZap />,
  sequence: <ListOrdered />,
  process: <Rows3 />,
};

const iconItem = (name: string): InsertItem => ({
  id: `icon:${name}`,
  label: name,
  icon: <CanvasIconView name={name} />,
  make: () => newIcon(name),
});

const logoItem = (name: string): InsertItem => ({
  ...iconItem(name),
  label: withoutPrefix(name),
});

const REST = ICON_NAMES.filter((name) => !COMMON_ICONS.includes(name));

export const CATEGORIES: InsertCategory[] = [
  {
    id: "diagrams",
    label: "Diagram as code",
    description: "Write what is in it, and it is drawn",
    icon: <CodeXml />,
    items: CANVAS_DIAGRAMS.map((diagram) => ({
      id: `diagram:${diagram}`,
      label: DIAGRAM_NAMES[diagram],
      icon: DIAGRAM_ICONS[diagram],
      make: () => newDiagram(diagram, STARTERS[diagram]),
    })),
  },
  {
    id: "examples",
    label: "Diagram catalogue",
    description: "Examples to start from",
    icon: <LayoutTemplate />,
    items: EXAMPLES.map(({ name, diagram, code }) => ({
      id: `example:${name}`,
      label: name,
      icon: DIAGRAM_ICONS[diagram],
      make: () => newDiagram(diagram, code),
    })),
  },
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
    id: "logos",
    label: "Tech logo",
    description: `Languages, databases and clouds, ${String(Math.floor(LOGO_NAMES.length / 100) * 100)}+ logos`,
    icon: <Boxes />,
    items: LOGO_NAMES.map(logoItem),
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
  const drawn = [...itemsOf("diagrams"), ...itemsOf("examples")];
  const all = [
    ...SINGLES,
    ...drawn,
    ...itemsOf("shapes"),
    ...itemsOf("devices"),
    ...itemsOf("icons"),
    ...itemsOf("logos"),
  ];
  const found = all.filter(({ label }) => {
    const name = label.toLowerCase().replaceAll("-", " ");
    return words.every((word) => name.includes(word));
  });
  return found.slice(0, SHOWN);
}

// The first of them; typing finds the rest.
export const firstItems = (items: InsertItem[]) => items.slice(0, 2 * SHOWN);
