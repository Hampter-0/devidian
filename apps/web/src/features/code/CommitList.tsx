import type { RepoCommit, Repository } from "@devidian/shared";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Card } from "../../components/ui/Card.js";
import { reasonOf } from "../../lib/api.js";
import { timeAgo } from "../../lib/time-ago.js";
import { listCommits } from "./repositories.api.js";

interface CommitListProps {
  projectKey: string;
  repository: Repository;
  branch: string;
}

const SHORT_SHA = 7;

export function CommitList({ projectKey, repository, branch }: CommitListProps) {
  const [commits, setCommits] = useState<RepoCommit[]>();
  const [failure, setFailure] = useState<string>();
  const { id, syncedAt } = repository;

  useEffect(() => {
    let current = true;
    listCommits(projectKey, id, branch)
      .then((found) => {
        if (current) {
          setCommits(found);
          setFailure(undefined);
        }
      })
      .catch((error: unknown) => {
        if (current) {
          setFailure(reasonOf(error));
        }
      });
    return () => {
      current = false;
    };
  }, [projectKey, id, branch, syncedAt]);

  if (failure) {
    return <Alert>{failure}</Alert>;
  }
  if (!commits) {
    return <p className="text-sm text-text-muted">Loading commits…</p>;
  }
  if (commits.length === 0) {
    return <p className="text-sm text-text-muted">There are no commits yet.</p>;
  }
  return (
    <Card className="p-0">
      <ul aria-label="Commits" className="divide-y divide-border">
        {commits.map(({ sha, title, url, author, committedAt }) => (
          <li key={sha} className="flex items-baseline gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="font-medium break-words hover:underline"
              >
                {title}
              </a>
              <p className="truncate text-text-muted">
                {author} - {timeAgo(committedAt)}
              </p>
            </div>
            <code className="shrink-0 text-xs text-text-muted">{sha.slice(0, SHORT_SHA)}</code>
          </li>
        ))}
      </ul>
    </Card>
  );
}
