import type { GithubApp, Repository, Section } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { Card } from "../../components/ui/Card.js";
import { ConnectRepositoryDialog } from "./ConnectRepositoryDialog.js";
import { RepositoryRow } from "./RepositoryRow.js";

interface RepositoryListProps {
  projectKey: string;
  repositories: Repository[];
  sections: Section[];
  app: GithubApp | null;
  isAdmin: boolean;
}

export function RepositoryList(props: RepositoryListProps) {
  const { projectKey, repositories, sections, app, isAdmin } = props;
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-4">
      {repositories.length > 0 && (
        <Card className="p-0">
          <ul aria-label="Repositories" className="divide-y divide-border">
            {repositories.map((repository) => (
              <RepositoryRow
                key={repository.id}
                projectKey={projectKey}
                repository={repository}
                sections={sections}
              />
            ))}
          </ul>
        </Card>
      )}
      <Button
        variant="secondary"
        onClick={() => {
          setAdding(true);
        }}
      >
        <Plus />
        Connect a repository
      </Button>
      {adding && (
        <ConnectRepositoryDialog
          projectKey={projectKey}
          app={app}
          isAdmin={isAdmin}
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
