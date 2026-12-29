import type { SecretBox } from "../../config/secret-box.js";
import type { GithubAppRepository, GithubAppRow } from "./github-app.repository.js";
import { createGithubClient, type GithubClient } from "./github-client.js";
import { createGithubHost } from "./github-host.js";
import { createGitlabHost, type AskHost } from "./gitlab-host.js";
import { RepoHostError } from "./repo-host.js";
import type { RepositoryRow } from "./repositories.repository.js";

interface HostsParts {
  apps: Pick<GithubAppRepository, "find">;
  box: SecretBox;
  ask: AskHost;
}

function opened(box: SecretBox, locked: string) {
  try {
    return box.open(locked);
  } catch {
    throw new RepoHostError(
      "AUTH_SECRET of this server changed, so the saved key can't be read. Connect it again.",
    );
  }
}

// Knows how to talk to where each repository is.
export function createRepoHosts({ apps, box, ask }: HostsParts) {
  let known: { app: GithubAppRow; client: GithubClient } | undefined;

  async function github() {
    const app = await apps.find();
    if (!app) {
      throw new RepoHostError("GitHub isn't connected");
    }
    if (known?.app.id !== app.id) {
      const privateKey = opened(box, app.privateKey);
      known = { app, client: createGithubClient({ clientId: app.clientId, privateKey }) };
    }
    return known.client;
  }

  function gitlab({
    host,
    externalId,
    token,
  }: Pick<RepositoryRow, "host" | "externalId" | "token">) {
    return createGitlabHost(ask, { host, project: externalId, token: opened(box, token ?? "") });
  }

  return {
    github,
    gitlab,
    of: async (row: RepositoryRow) => {
      if (row.provider === "gitlab") {
        return gitlab(row);
      }
      return createGithubHost(await github(), row.installationId ?? 0, row.externalId);
    },
  };
}

export type RepoHosts = ReturnType<typeof createRepoHosts>;
