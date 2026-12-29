import type { GithubApp, GithubRepository } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Select } from "../../components/ui/Select.js";
import { reasonOf } from "../../lib/api.js";
import { listGithubRepositories } from "./repositories.api.js";

interface GithubChoiceProps {
  app: GithubApp | null;
  isAdmin: boolean;
}

function labelOf({ path, private: isPrivate }: GithubRepository) {
  if (isPrivate) {
    return `${path} (private)`;
  }
  return path;
}

function useGithubRepositories(asks: boolean) {
  const [repositories, setRepositories] = useState<GithubRepository[]>();
  const [failure, setFailure] = useState<string>();
  useEffect(() => {
    if (!asks) {
      return;
    }
    listGithubRepositories()
      .then(setRepositories)
      .catch((error: unknown) => {
        setFailure(reasonOf(error));
      });
  }, [asks]);
  return { repositories, failure };
}

// Which of the repositories on GitHub, or what has to happen first.
export function GithubChoice({ app, isAdmin }: GithubChoiceProps) {
  const { repositories, failure } = useGithubRepositories(isAdmin && app !== null);

  if (!isAdmin) {
    return (
      <p className="text-sm text-text-muted">
        Ask an owner or admin to connect a repository on GitHub. They decide who sees which one.
      </p>
    );
  }
  if (!app) {
    return (
      <p className="text-sm text-text-muted">
        Connect GitHub to the workspace first, under{" "}
        <Link to="/settings/integrations" className="text-obsidian-300 hover:underline">
          Settings &gt; Integrations
        </Link>
        .
      </p>
    );
  }
  if (failure) {
    return <Alert>{failure}</Alert>;
  }
  if (!repositories) {
    return <p className="text-sm text-text-muted">Loading repositories…</p>;
  }
  return (
    <div className="space-y-2">
      <Select
        label="Repository"
        name="externalId"
        options={[
          { value: "", label: "Pick a repository" },
          ...repositories.map((one) => ({ value: one.externalId, label: labelOf(one) })),
        ]}
      />
      <p className="text-sm text-text-muted">
        Not in the list?{" "}
        <a
          href={app.installUrl}
          target="_blank"
          rel="noreferrer"
          className="text-obsidian-300 hover:underline"
        >
          Choose what the app can see on GitHub
        </a>
      </p>
    </div>
  );
}
