import type { NoteVersion, OpenNoteVersion } from "@devidian/shared";
import { useEffect, useState } from "react";
import { getVersion, listVersions } from "./versions.api.js";

// The older versions of a note and the one that is being looked at, which starts as the newest.
export function useVersions(base: string, noteId: string) {
  const [versions, setVersions] = useState<NoteVersion[]>();
  const [chosen, setChosen] = useState<string>();
  const [shown, setShown] = useState<OpenNoteVersion>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listVersions(base, noteId).then(
      (found) => {
        setVersions(found);
        setChosen(found[0]?.id);
      },
      () => {
        setFailed(true);
      },
    );
  }, [base, noteId]);

  useEffect(() => {
    if (!chosen) {
      return undefined;
    }
    let current = true;
    getVersion(base, noteId, chosen).then(
      (found) => {
        if (current) {
          setShown(found);
        }
      },
      () => {
        if (current) {
          setFailed(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [base, noteId, chosen]);

  let ready = shown;
  if (shown?.id !== chosen) {
    ready = undefined;
  }
  return { versions, chosen, choose: setChosen, shown: ready, failed };
}
