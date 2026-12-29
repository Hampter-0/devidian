import type { ChainedCommands } from "@tiptap/core";
import {
  AtSign,
  ChartBarBig,
  Code2,
  Heading1,
  Heading2,
  FileInput,
  Heading3,
  Image,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Paperclip,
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
  // Asks for files, in a text that takes them.
  picks?: "images" | "files";
  // Only for a text that can link to notes.
  notes?: boolean;
  // Asks for a poll, in a text that can hold one.
  polls?: boolean;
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
  { label: "Checklist", icon: <ListChecks />, group: 2, run: (chain) => chain.toggleTaskList() },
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
  { label: "Image", icon: <Image />, group: 3, picks: "images" },
  { label: "Add files", icon: <Paperclip />, group: 3, picks: "files" },
  {
    label: "Embed a note",
    icon: <FileInput />,
    group: 3,
    notes: true,
    run: (chain) => chain.insertContent("![["),
  },
  { label: "Poll", icon: <ChartBarBig />, group: 3, polls: true },
  ...BLOCKS,
];

interface TextAbilities {
  takesFiles: boolean;
  linksNotes: boolean;
  holdsPolls: boolean;
}

export function matchingCommands(query: string, abilities: TextAbilities) {
  const { takesFiles, linksNotes, holdsPolls } = abilities;
  const needle = query.toLowerCase();
  return COMMANDS.filter(
    ({ label, picks, notes, polls }) =>
      (takesFiles || !picks) &&
      (linksNotes || !notes) &&
      (holdsPolls || !polls) &&
      label.toLowerCase().includes(needle),
  );
}
