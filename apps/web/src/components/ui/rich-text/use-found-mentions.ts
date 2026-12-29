import { hasWords, searchWords, type Person } from "@devidian/shared";
import { useContext, useEffect, useState } from "react";
import { MentionsContext, type FoundMention } from "./mention-context.js";

const TYPING_PAUSE = 150;
const NOTHING: FoundMention[] = [];

// After a whole name people go on with their sentence.
function isSearch(query: string, people: Person[]) {
  const lower = query.toLowerCase();
  const named = people.some(({ name }) => lower.startsWith(`${name.toLowerCase()} `));
  return /^\S/.test(query) && !named;
}

// The tasks and notes that fit what is typed after an @.
export function useFoundMentions(query: string | undefined, people: Person[]) {
  const { find } = useContext(MentionsContext);
  const [found, setFound] = useState(NOTHING);
  let wanted = "";
  if (query !== undefined && isSearch(query, people)) {
    wanted = query;
  }

  useEffect(() => {
    if (!find || wanted === "") {
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      find(wanted).then(
        (next) => {
          if (current) {
            setFound(next);
          }
        },
        () => undefined,
      );
    }, TYPING_PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [find, wanted]);

  if (wanted === "") {
    return NOTHING;
  }
  // What was found before the last letters stays as long as it fits.
  const words = searchWords(wanted);
  return found.filter(({ label, reference = "" }) => hasWords(`${reference} ${label}`, words));
}
