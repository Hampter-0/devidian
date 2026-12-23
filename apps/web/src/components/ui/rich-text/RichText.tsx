import { splitMentions, type Person } from "@devidian/shared";
import type { JSONContent } from "@tiptap/core";
import { useMemo, type ReactNode } from "react";
import { fileIdOf } from "../../../lib/file-links.js";
import { isSafeHref } from "./links.js";
import { parseMarkdown } from "./markdown.js";

type Mark = NonNullable<JSONContent["marks"]>[number];

const MARKS: Record<string, "strong" | "em" | "s" | "u" | "mark" | "code"> = {
  bold: "strong",
  italic: "em",
  strike: "s",
  underline: "u",
  highlight: "mark",
  code: "code",
};

const BLOCKS: Record<string, "p" | "ul" | "ol" | "li" | "blockquote" | "tr"> = {
  paragraph: "p",
  bulletList: "ul",
  orderedList: "ol",
  listItem: "li",
  blockquote: "blockquote",
  tableRow: "tr",
};

const HEADINGS = ["h1", "h2", "h3"] as const;

function marked(content: ReactNode, mark: Mark) {
  const href: unknown = mark.attrs?.href;
  if (mark.type === "link" && isSafeHref(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  }
  const Tag = MARKS[mark.type];
  if (!Tag) {
    return content;
  }
  return <Tag>{content}</Tag>;
}

function words(text: string, people: Person[]) {
  return splitMentions(text, people).map((part, index) => {
    if (index % 2 === 0) {
      return part;
    }
    return (
      <span key={index} data-mention>
        {part}
      </span>
    );
  });
}

interface Reading {
  people: Person[];
  // Opens an image; without it only the names of images show, as in an excerpt.
  onImage?: (id: string, name: string) => void;
}

function TextImage({ node, onImage }: Pick<Reading, "onImage"> & { node: JSONContent }) {
  const { src = "", alt = "" } = (node.attrs ?? {}) as { src?: string; alt?: string };
  const id = fileIdOf(src);
  if (!id && isSafeHref(src)) {
    return (
      <a href={src} target="_blank" rel="noreferrer">
        {alt || src}
      </a>
    );
  }
  if (!id || !onImage) {
    return alt;
  }
  return (
    <button
      type="button"
      aria-label={`Open ${alt}`}
      className="cursor-zoom-in"
      onClick={() => {
        onImage(id, alt);
      }}
    >
      <img src={src} alt={alt} />
    </button>
  );
}

function Block({ node, people, onImage }: Reading & { node: JSONContent }): ReactNode {
  if (node.type === "text") {
    return (node.marks ?? []).reduceRight<ReactNode>(marked, words(node.text ?? "", people));
  }
  if (node.type === "image") {
    return <TextImage node={node} onImage={onImage} />;
  }
  const inside = (node.content ?? []).map((child, index) => (
    <Block key={index} node={child} people={people} onImage={onImage} />
  ));
  const level = Number(node.attrs?.level ?? 1);
  const span = {
    colSpan: Number(node.attrs?.colspan ?? 1),
    rowSpan: Number(node.attrs?.rowspan ?? 1),
  };
  const Heading = HEADINGS[level - 1] ?? "h3";
  const Tag = BLOCKS[node.type ?? ""];
  switch (node.type) {
    case "hardBreak":
      return <br />;
    case "horizontalRule":
      return <hr />;
    case "heading":
      return <Heading>{inside}</Heading>;
    case "codeBlock":
      return (
        <pre>
          <code>{inside}</code>
        </pre>
      );
    case "table":
      return (
        <table>
          <tbody>{inside}</tbody>
        </table>
      );
    case "tableHeader":
      return <th {...span}>{inside}</th>;
    case "tableCell":
      return <td {...span}>{inside}</td>;
    case "orderedList":
      return <ol start={Number(node.attrs?.start ?? 1)}>{inside}</ol>;
    default:
      return (Tag && <Tag>{inside}</Tag>) ?? inside;
  }
}

// Stored rich text, to read. It is built from known parts, so nothing in it can run.
interface RichTextProps extends Partial<Reading> {
  text: string;
}

export function RichText({ text, people = [], onImage }: RichTextProps) {
  const content = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className="rich-text">
      <Block node={content} people={people} onImage={onImage} />
    </div>
  );
}
