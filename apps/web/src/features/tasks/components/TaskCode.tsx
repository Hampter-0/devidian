import { branchNameFor, type ProjectCode, type Task } from "@devidian/shared";
import { GitBranchPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BranchRow } from "../../../components/ui/code/BranchRow.js";
import { Button } from "../../../components/ui/Button.js";
import { getTaskCode } from "../../../components/ui/code/code.api.js";
import { CreateBranchDialog } from "../../../components/ui/code/CreateBranchDialog.js";
import { PullRow } from "../../../components/ui/code/PullRow.js";
import { repositoryNames } from "../../../components/ui/code/repository-name.js";
import { useLiveChanges } from "../../../lib/live/use-live-changes.js";

// The branches and pull requests that name the task, in a project with a repository.
export function TaskCode({ task }: { task: Task }) {
  const [code, setCode] = useState<ProjectCode>();
  const [creating, setCreating] = useState(false);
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

  if (!code || code.repositories.length === 0) {
    return null;
  }
  const names = repositoryNames(code.repositories);
  const withPull = new Set(code.pulls.map((pull) => `${pull.repositoryId} ${pull.branch}`));
  const branches = code.branches.filter(
    ({ repositoryId, name }) => !withPull.has(`${repositoryId} ${name}`),
  );
  const keys = new Map(code.repositories.map((one) => [one.id, one.projectKey]));
  return (
    <section data-part="code" aria-label="Code" className="space-y-2">
      <div className="flex h-8 items-center gap-2">
        <h3 className="text-sm font-medium">Code</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setCreating(true);
          }}
        >
          <GitBranchPlus />
          Create branch
        </Button>
      </div>
      {creating && (
        <CreateBranchDialog
          repositories={code.repositories}
          name={branchNameFor(`${projectKey}-${task.number.toString()}`, task.title)}
          onMade={() => void load().then(setCode)}
          onClose={() => {
            setCreating(false);
          }}
        />
      )}
      <ul className="divide-y divide-border rounded-lg border border-border empty:hidden">
        {code.pulls.map((pull) => (
          <PullRow
            key={`${pull.repositoryId} ${pull.number.toString()}`}
            pull={pull}
            projectKey={keys.get(pull.repositoryId) ?? projectKey}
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
