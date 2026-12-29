import type { ProjectCode } from "@devidian/shared";
import { Card } from "../../components/ui/Card.js";
import { BranchRow } from "../../components/ui/code/BranchRow.js";
import { repositoryNames } from "../../components/ui/code/repository-name.js";

export function BranchList({ code }: { code: ProjectCode }) {
  const names = repositoryNames(code.repositories);
  if (code.branches.length === 0) {
    return <p className="text-sm text-text-muted">There are no branches yet.</p>;
  }
  return (
    <Card className="p-0">
      <ul aria-label="Branches" className="divide-y divide-border">
        {code.branches.map((branch) => (
          <BranchRow
            key={`${branch.repositoryId} ${branch.name}`}
            branch={branch}
            repository={names.get(branch.repositoryId)}
          />
        ))}
      </ul>
    </Card>
  );
}
