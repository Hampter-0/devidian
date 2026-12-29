import { fileType, splitMentions, type Person } from "@devidian/shared";
import type { JSONContent } from "@tiptap/core";
import { Fragment, useContext, useMemo, type ReactNode } from "react";
import { fileIdOf } from "../../../lib/file-links.js";
import { splitTaskRefs, TaskKeysContext } from "./task-refs.js";
import { TaskRef } from "./TaskRef.js";
import { isSafeHref } from "./links.js";
import { PersonLink } from "./PersonLink.js";
import { TextLink } from "./TextLink.js";
import { usePersonCard } from "./use-person-card.js";
import { parseMarkdown, plainText } from "./markdown.js";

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
    return <TextLink href={href}>{content}</TextLink>;
  }
  const Tag = MARKS[mark.type];
  if (!Tag) {
    return content;
  }
  return <Tag>{content}</Tag>;
}

function withTaskRefs(text: string, keys: string[]) {
  return splitTaskRefs(text, keys).map((part, index) => {
    if (index % 2 === 0) {
      return part;
    }
    return <TaskRef key={index} name={part} />;
  });
}

function words(text: string, people: Person[], keys: string[]) {
  return splitMentions(text, people).map((part, index) => {
    if (index % 2 === 0) {
      return <Fragment key={index}>{withTaskRefs(part, keys)}</Fragment>;
    }
    return (
      <PersonLink key={index} id={people.find(({ name }) => part === `@${name}`)?.id ?? ""} mention>
        {part}
      </PersonLink>
    );
  });
}

interface Reading {
  people: Person[];
  // Opens an image or file; without it only their names show, as in an excerpt.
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
  const { kind, label } = fileType(alt);
  if (kind !== "image") {
    return (
      <button
        type="button"
        data-file={src}
        data-label={label}
        onClick={() => {
          onImage(id, alt);
        }}
      >
        {alt}
      </button>
    );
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

function itemName({ content = [] }: JSONContent) {
  return content.slice(0, 1).map(plainText).join("").trim();
}

function Block({ node, people, onImage }: Reading & { node: JSONContent }): ReactNode {
  const taskKeys = useContext(TaskKeysContext);
  if (node.type === "text") {
    const marks = node.marks ?? [];
    let keys = taskKeys;
    if (marks.some(({ type }) => type === "link" || type === "code")) {
      keys = [];
    }
    return marks.reduceRight<ReactNode>(marked, words(node.text ?? "", people, keys));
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
          <code>{plainText(node).replace(/\n$/, "")}</code>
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
    case "taskList":
      return <ul data-type="taskList">{inside}</ul>;
    case "taskItem": {
      const checked = node.attrs?.checked === true;
      return (
        <li data-checked={checked}>
          <label>
            <input type="checkbox" checked={checked} disabled aria-label={itemName(node)} />
          </label>
          <div>{inside}</div>
        </li>
      );
    }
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
  const { handlers, card } = usePersonCard();
  return (
    <div className="rich-text" {...handlers}>
      <Block node={content} people={people} onImage={onImage} />
      {card}
    </div>
  );
}
