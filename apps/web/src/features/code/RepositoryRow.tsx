import type { Repository, Section } from "@devidian/shared";
import { Ellipsis, KeyRound, ListChecks, Unlink } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { DropdownMenu } from "../../components/ui/DropdownMenu.js";
import { timeAgo } from "../../lib/time-ago.js";
import { DisconnectRepositoryDialog } from "./DisconnectRepositoryDialog.js";
import { PROVIDER_LABELS } from "./repository-choices.js";
import { RepositoryRulesDialog } from "./RepositoryRulesDialog.js";
import { RepositoryTokenDialog } from "./RepositoryTokenDialog.js";

interface RepositoryRowProps {
  projectKey: string;
  repository: Repository;
  sections: Section[];
}

function StateLine({ problem, syncedAt }: Repository) {
  if (problem) {
    return <p className="text-danger">{problem}</p>;
  }
  if (!syncedAt) {
    return <p className="text-text-muted">Not read yet</p>;
  }
  return <p className="text-text-muted">Last update {timeAgo(syncedAt).toLowerCase()}</p>;
}

export function RepositoryRow({ projectKey, repository, sections }: RepositoryRowProps) {
  const [dialog, setDialog] = useState<"rules" | "token" | "disconnect">();
  const { path, provider } = repository;

  function close() {
    setDialog(undefined);
  }

  const opens = (which: typeof dialog) => () => {
    setDialog(which);
  };

  const items = [{ label: "Move tasks along", icon: <ListChecks />, onSelect: opens("rules") }];
  if (provider === "gitlab") {
    items.push({ label: "New access token", icon: <KeyRound />, onSelect: opens("token") });
  }
  const shared = { projectKey, repository, onClose: close };

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{path}</p>
        <p className="text-text-muted">{PROVIDER_LABELS[provider]}</p>
        <StateLine {...repository} />
      </div>
      <DropdownMenu
        align="end"
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${path}`}>
            <Ellipsis />
          </Button>
        }
        items={[
          ...items,
          { label: "Disconnect", icon: <Unlink />, danger: true, onSelect: opens("disconnect") },
        ]}
      />
      {dialog === "rules" && <RepositoryRulesDialog {...shared} sections={sections} />}
      {dialog === "token" && <RepositoryTokenDialog {...shared} />}
      {dialog === "disconnect" && <DisconnectRepositoryDialog {...shared} />}
    </li>
  );
}
