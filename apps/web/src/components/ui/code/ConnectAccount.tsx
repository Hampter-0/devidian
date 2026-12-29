import type { RepoProvider } from "@devidian/shared";
import { GithubAccountButton } from "./GithubAccountButton.js";
import { GitlabAccountForm } from "./GitlabAccountForm.js";

interface ConnectAccountProps {
  repository: { id: string; provider: RepoProvider; path: string; host: string };
  // What they need it for, such as "see the changes".
  purpose: string;
  onDone: () => void;
}

const NAMES = { github: "GitHub", gitlab: "GitLab" };

// Someone does things on GitHub and GitLab as themselves, so what they may do there counts here.
export function ConnectAccount({ repository, purpose, onDone }: ConnectAccountProps) {
  const { provider, host } = repository;
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        Connect your own {NAMES[provider]} account to {purpose}. You can do here what you can do
        there, under your own name.
      </p>
      {provider === "github" && <GithubAccountButton />}
      {provider === "gitlab" && (
        <GitlabAccountForm repositoryId={repository.id} host={host} onDone={onDone} />
      )}
    </div>
  );
}
