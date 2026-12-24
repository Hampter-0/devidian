import Highlight from "@tiptap/extension-highlight";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { CHECKLIST } from "./checklist.js";
import { TextImage } from "./image.js";
import { NoteEmbed } from "./note-embed.js";

// What text can hold. Reading, writing and showing it all go by this list.
export const RICH_TEXT = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { defaultProtocol: "https", protocols: ["mailto"] },
    // A line after the last block would count as an edit.
    trailingNode: false,
  }),
  Highlight,
  TextImage,
  NoteEmbed,
  ...CHECKLIST,
  TableKit.configure({ table: { resizable: false } }),
];
