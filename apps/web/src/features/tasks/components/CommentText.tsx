import type { Person } from "@devidian/shared";
import { splitMentions } from "../mentions.js";
import { LinkedText } from "./LinkedText.js";

// A comment's text, with the people it names and its web addresses in colour.
export function CommentText({ text, people }: { text: string; people: Person[] }) {
  return splitMentions(text, people).map((part, index) => {
    if (index % 2 === 0) {
      return <LinkedText key={index} text={part} />;
    }
    return (
      <span key={index} className="text-obsidian-300">
        {part}
      </span>
    );
  });
}
