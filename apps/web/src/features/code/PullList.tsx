import type { ProjectCode } from "@devidian/shared";
import { useState } from "react";
import { Card } from "../../components/ui/Card.js";
import { PullRow } from "../../components/ui/code/PullRow.js";
import { repositoryNames } from "../../components/ui/code/repository-name.js";
import { Segments } from "../../components/ui/Segments.js";

type Which = "open" | "closed";
const WHICH: { value: Which; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

interface PullListProps {
  projectKey: string;
  code: ProjectCode;
}

export function PullList({ projectKey, code }: PullListProps) {
  const [which, setWhich] = useState<Which>("open");
  const names = repositoryNames(code.repositories);
  const shown = code.pulls.filter(
    ({ state }) => (state === "open" || state === "draft") === (which === "open"),
  );
  return (
    <div className="space-y-4">
      <div className="flex">
        <Segments label="Pull requests to show" value={which} options={WHICH} onChange={setWhich} />
      </div>
      {shown.length === 0 && (
        <p className="text-sm text-text-muted">There are no {which} pull requests.</p>
      )}
      {shown.length > 0 && (
        <Card className="p-0">
          <ul aria-label="Pull requests" className="divide-y divide-border">
            {shown.map((pull) => (
              <PullRow
                key={`${pull.repositoryId} ${pull.number.toString()}`}
                pull={pull}
                projectKey={projectKey}
                repository={names.get(pull.repositoryId)}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
