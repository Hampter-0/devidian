import type { Sprint } from "@devidian/shared";
import { useEffect, useState } from "react";
import { listSprints } from "./sprints.api.js";

// The sprints a task of the project can go in; read from the server unless the view has them.
export function useOpenSprints(projectKey: string, known: Sprint[] | undefined) {
  const [loaded, setLoaded] = useState<Sprint[]>([]);
  const missing = known === undefined;

  useEffect(() => {
    if (!missing) {
      return;
    }
    let current = true;
    listSprints(projectKey).then(
      (sprints) => {
        if (current) {
          setLoaded(sprints);
        }
      },
      // A task shared with you can be in a project you don't see.
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [projectKey, missing]);

  return (known ?? loaded).filter(({ state }) => state !== "completed");
}
