import type { ChainedCommands } from "@tiptap/core";
import {
  AtSign,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Link,
  List,
  ListOrdered,
  Minus,
  Smile,
  Table,
  TextQuote,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Panel } from "./use-rich-text.js";

export interface TextCommand {
  label: string;
  icon: ReactNode;
  // Commands that belong together; a line sets the groups apart.
  group: number;
  run?: (chain: ChainedCommands) => ChainedCommands;
  opens?: Panel;
}

export const LISTS: TextCommand[] = [
  {
    label: "Bulleted list",
    icon: <List />,
    group: 2,
    run: (chain) => chain.toggleBulletList(),
  },
  {
    label: "Numbered list",
    icon: <ListOrdered />,
    group: 2,
    run: (chain) => chain.toggleOrderedList(),
  },
];

export const BLOCKS: TextCommand[] = [
  {
    label: "Table",
    icon: <Table />,
    group: 4,
    run: (chain) => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }),
  },
  { label: "Divider", icon: <Minus />, group: 4, run: (chain) => chain.setHorizontalRule() },
  { label: "Quote", icon: <TextQuote />, group: 4, run: (chain) => chain.toggleBlockquote() },
  { label: "Code block", icon: <Code2 />, group: 4, run: (chain) => chain.toggleCodeBlock() },
];

// Everything the / menu offers, in order.
export const COMMANDS: TextCommand[] = [
  {
    label: "Large heading",
    icon: <Heading1 />,
    group: 1,
    run: (chain) => chain.toggleHeading({ level: 1 }),
  },
  {
    label: "Medium heading",
    icon: <Heading2 />,
    group: 1,
    run: (chain) => chain.toggleHeading({ level: 2 }),
  },
  {
    label: "Small heading",
    icon: <Heading3 />,
    group: 1,
    run: (chain) => chain.toggleHeading({ level: 3 }),
  },
  ...LISTS,
  { label: "Mention", icon: <AtSign />, group: 3, run: (chain) => chain.insertContent("@") },
  { label: "Emoji", icon: <Smile />, group: 3, opens: "emoji" },
  { label: "Insert link", icon: <Link />, group: 3, opens: "link" },
  ...BLOCKS,
];

export function matchingCommands(query: string) {
  const needle = query.toLowerCase();
  return COMMANDS.filter(({ label }) => label.toLowerCase().includes(needle));
}
