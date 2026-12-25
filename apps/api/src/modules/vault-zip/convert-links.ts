import { attachmentPath } from "@devidian/shared";
import { posix } from "node:path";

// Code is matched first, as brackets in it are just code.
const LINK =
  /```[\s\S]*?(?:```|$)|`[^`\n]+`|(!?)\[\[([^\]\n]+?)\]\]|(!?)\[([^\]\n]*)\]\((<[^>\n]+>|[^)\s\n]+)(?:\s+"[^"\n]*")?\)/g;
const END = /\\?[|#]/;
const CANVAS = /\.canvas$/i;

export interface Places {
  // The title of the note at this path, or by this name anywhere.
  noteAt: (path: string) => string | undefined;
  // The id a file at this path gets, or by this name anywhere.
  fileAt: (path: string) => { id: string; name: string } | undefined;
}

function decoded(url: string) {
  try {
    return decodeURIComponent(url);
  } catch {
    return url;
  }
}

function shownFile({ id, name }: { id: string; name: string }) {
  return `![${name.replace(/[[\]\n]/g, "-")}](${attachmentPath(id)})`;
}

// Points the links in a markdown file at what its notes and files became here.
export function convertLinks(markdown: string, folder: string, { noteAt, fileAt }: Places) {
  // From the folder it is in first, then from the top.
  const find = <T>(path: string, at: (path: string) => T | undefined) =>
    at(posix.normalize(posix.join(folder, path))) ?? at(posix.normalize(path));

  function wikilink(whole: string, bang: string, inside: string) {
    const end = inside.search(END);
    let [target, rest] = [inside.trim(), ""];
    if (end !== -1) {
      [target, rest] = [inside.slice(0, end).trim(), inside.slice(end)];
    }
    if (CANVAS.test(target)) {
      const drawn = find(target.replace(CANVAS, ""), noteAt);
      return (drawn && `${bang}[[${drawn}#^canvas]]`) ?? whole;
    }
    const title = find(target.replace(/\.md$/i, ""), noteAt);
    if (title) {
      return `${bang}[[${title}${rest}]]`;
    }
    const file = find(target, fileAt);
    return (file && shownFile(file)) ?? whole;
  }

  function link(whole: string, bang: string, words: string, url: string) {
    const target = decoded(url.replace(/^<|>$/g, ""));
    if (/^([a-z][a-z\d+.-]*:|\/|#)/i.test(target)) {
      return whole;
    }
    const [path = ""] = target.split("#");
    if (/\.md$/i.test(path)) {
      const title = find(path.replace(/\.md$/i, ""), noteAt);
      if (!title) {
        return whole;
      }
      if (bang || words === "" || words === title) {
        return `${bang}[[${title}]]`;
      }
      return `[[${title}|${words}]]`;
    }
    const file = find(path, fileAt);
    return (file && shownFile(file)) ?? whole;
  }

  return markdown.replace(
    LINK,
    (
      whole: string,
      wikiBang: string | undefined,
      inside: string | undefined,
      bang: string | undefined,
      words: string | undefined,
      url: string | undefined,
    ) => {
      if (inside !== undefined) {
        return wikilink(whole, wikiBang ?? "", inside);
      }
      if (url !== undefined) {
        return link(whole, bang ?? "", words ?? "", url);
      }
      return whole;
    },
  );
}
