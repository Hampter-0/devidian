import type { ProjectCode, Task } from "@devidian/shared";
import { useCallback, useEffect, useState } from "react";
import { BranchRow } from "../../../components/ui/code/BranchRow.js";
import { getTaskCode } from "../../../components/ui/code/code.api.js";
import { PullRow } from "../../../components/ui/code/PullRow.js";
import { repositoryNames } from "../../../components/ui/code/repository-name.js";
import { useLiveChanges } from "../../../lib/live/use-live-changes.js";

// The branches and pull requests that name the task. Without any there is nothing to show.
export function TaskCode({ task }: { task: Task }) {
  const [code, setCode] = useState<ProjectCode>();
  const { id, projectKey } = task;

  const load = useCallback(async () => {
    try {
      return await getTaskCode(id);
    } catch {
      // It just doesn't show then.
      return undefined;
    }
  }, [id]);

  useEffect(() => {
    let current = true;
    void load().then((found) => {
      if (current) {
        setCode(found);
      }
    });
    return () => {
      current = false;
    };
  }, [load]);
  useLiveChanges(`project:${projectKey}`, () => void load().then(setCode));

  if (!code || code.branches.length + code.pulls.length === 0) {
    return null;
  }
  const names = repositoryNames(code.repositories);
  const withPull = new Set(code.pulls.map((pull) => `${pull.repositoryId} ${pull.branch}`));
  const branches = code.branches.filter(
    ({ repositoryId, name }) => !withPull.has(`${repositoryId} ${name}`),
  );
  return (
    <section aria-label="Code" className="space-y-2">
      <h3 className="text-sm font-medium">Code</h3>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {code.pulls.map((pull) => (
          <PullRow
            key={`${pull.repositoryId} ${pull.number.toString()}`}
            pull={pull}
            repository={names.get(pull.repositoryId)}
            hidesTasks
          />
        ))}
        {branches.map((branch) => (
          <BranchRow
            key={`${branch.repositoryId} ${branch.name}`}
            branch={branch}
            repository={names.get(branch.repositoryId)}
            hidesTasks
          />
        ))}
      </ul>
    </section>
  );
}
