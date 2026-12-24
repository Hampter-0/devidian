import { tagSchema } from "@devidian/shared";
import { useState } from "react";

function shownTag(query: string, picked: string | undefined) {
  if (query.trim() === "") {
    return picked;
  }
  if (!query.trim().startsWith("#")) {
    return undefined;
  }
  return tagSchema.safeParse(query).data;
}

// What is searched for, or the tag whose notes are listed.
export function useTagFilter() {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string>();
  // On a phone the list covers the open note, until one is picked.
  const [listFirst, setListFirst] = useState(false);
  return {
    query,
    setQuery,
    tag: shownTag(query, picked),
    listFirst,
    showTag: (next: string | undefined) => {
      setQuery("");
      setPicked(next);
      setListFirst(next !== undefined);
    },
    showNote: () => {
      setListFirst(false);
    },
  };
}

export type TagFilter = ReturnType<typeof useTagFilter>;
