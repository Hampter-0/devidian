import type { ProjectCode } from "@devidian/shared";
import { useState } from "react";
import { Select } from "../../components/ui/Select.js";
import { CommitList } from "./CommitList.js";

interface CommitsTabProps {
  projectKey: string;
  code: ProjectCode;
}

export function CommitsTab({ projectKey, code }: CommitsTabProps) {
  const [repositoryId, setRepositoryId] = useState<string>();
  const [branch, setBranch] = useState<string>();
  const { repositories, branches } = code;
  const repository = repositories.find(({ id }) => id === repositoryId) ?? repositories[0];
  if (!repository) {
    return null;
  }
  const names = branches
    .filter((one) => one.repositoryId === repository.id)
    .map(({ name }) => name);
  const shown = names.find((name) => name === branch) ?? repository.defaultBranch ?? names[0];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {repositories.length > 1 && (
          <Select
            label="Repository"
            value={repository.id}
            options={repositories.map(({ id, path }) => ({ value: id, label: path }))}
            onChange={(event) => {
              setRepositoryId(event.currentTarget.value);
            }}
          />
        )}
        <Select
          label="Branch"
          value={shown}
          options={names.map((name) => ({ value: name, label: name }))}
          onChange={(event) => {
            setBranch(event.currentTarget.value);
          }}
        />
      </div>
      {shown && (
        <CommitList
          key={`${repository.id} ${shown}`}
          projectKey={projectKey}
          repository={repository}
          branch={shown}
        />
      )}
    </div>
  );
}
