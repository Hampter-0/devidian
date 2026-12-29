import type { CodeAccount, SessionUser } from "@devidian/shared";
import { z } from "zod";
import type { SecretBox } from "../../config/secret-box.js";
import type { CodeAccountRow, CodeAccountsRepository } from "./code-accounts.repository.js";
import type { GithubAppRepository } from "./github-app.repository.js";
import { createGithubPerson } from "./github-person.js";
import { githubSignInUrl, nextToken, tokenForCode } from "./github-sign-in.js";
import type { AskHost } from "./gitlab-host.js";
import { createGitlabPerson } from "./gitlab-person.js";
import { SignInAgainError } from "./pull-host.js";
import { RepoHostError } from "./repo-host.js";

export interface CodeAccountsService {
  list: (actor: SessionUser) => Promise<CodeAccount[]>;
  // The page on GitHub where they say it is fine.
  startGithub: (actor: SessionUser, next: string) => Promise<string>;
  // Where they wanted to go; undefined when this wasn't asked for here.
  finishGithub: (actor: SessionUser, code: string, state: string) => Promise<string | undefined>;
  connectGitlab: (actor: SessionUser, host: string, token: string) => Promise<void>;
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  // Undefined when they have no account there, or its token doesn't work anymore.
  tokenOf: (
    actor: SessionUser,
    provider: CodeAccountRow["provider"],
    host: string,
  ) => Promise<string | undefined>;
}

interface AccountsParts {
  accounts: CodeAccountsRepository;
  apps: Pick<GithubAppRepository, "find">;
  ask: AskHost;
  box: SecretBox;
  appUrl: string;
}

export const GITHUB = "https://github.com";
const STATE_LASTS = 15 * 60 * 1000;
// So it doesn't run out halfway.
const SPARE = 5 * 60 * 1000;

const stateSchema = z.object({ userId: z.string(), next: z.string(), until: z.number() });
const githubUserSchema = z.object({ id: z.number(), login: z.string() });

export function createCodeAccountsService(parts: AccountsParts): CodeAccountsService {
  const { accounts, apps, ask, box, appUrl } = parts;
  const renewing = new Map<string, Promise<string | undefined>>();

  // Undefined when AUTH_SECRET changed since.
  function opened(locked: string) {
    try {
      return box.open(locked);
    } catch {
      return undefined;
    }
  }

  async function app() {
    const found = await apps.find();
    const clientSecret = found && opened(found.clientSecret);
    if (!clientSecret) {
      throw new RepoHostError("GitHub isn't connected. Ask an admin to connect it.");
    }
    return { clientId: found.clientId, clientSecret };
  }

  function stateIn(locked: string) {
    try {
      return stateSchema.parse(JSON.parse(box.open(locked)));
    } catch {
      return undefined;
    }
  }

  const lockOrNull = (text: string | null) => text && box.lock(text);

  async function renewed({ id, refreshToken: locked }: CodeAccountRow) {
    const refreshToken = locked && opened(locked);
    if (!refreshToken) {
      return undefined;
    }
    try {
      const next = await nextToken(await app(), refreshToken);
      await accounts.renew(id, {
        ...next,
        token: box.lock(next.token),
        refreshToken: lockOrNull(next.refreshToken),
      });
      return next.token;
    } catch (error) {
      if (error instanceof SignInAgainError) {
        return undefined;
      }
      throw error;
    }
  }

  // Once at a time, as GitHub takes each refresh token only once.
  function renew(row: CodeAccountRow) {
    const running = renewing.get(row.id);
    if (running) {
      return running;
    }
    const started = renewed(row).finally(() => renewing.delete(row.id));
    renewing.set(row.id, started);
    return started;
  }

  return {
    list: async ({ id: userId }) => {
      const rows = await accounts.list(userId);
      return rows.map(({ id, provider, host, name }) => ({ id, provider, host, name }));
    },
    startGithub: async ({ id: userId }, next) => {
      const { clientId } = await app();
      const state = box.lock(JSON.stringify({ userId, next, until: Date.now() + STATE_LASTS }));
      return githubSignInUrl(clientId, `${appUrl}/api/github-account/callback`, state);
    },
    finishGithub: async (actor, code, locked) => {
      const state = stateIn(locked);
      if (state?.userId !== actor.id || state.until < Date.now()) {
        return undefined;
      }
      const { token, refreshToken, expiresAt } = await tokenForCode(await app(), code);
      const { id, login } = githubUserSchema.parse(
        await createGithubPerson(token).ask("GET", "/user"),
      );
      await accounts.save({
        userId: actor.id,
        provider: "github",
        host: GITHUB,
        externalId: id.toString(),
        name: login,
        token: box.lock(token),
        refreshToken: lockOrNull(refreshToken),
        expiresAt,
      });
      return state.next;
    },
    connectGitlab: async (actor, host, token) => {
      try {
        const { id, username } = await createGitlabPerson(ask, host, token).me();
        await accounts.save({
          userId: actor.id,
          provider: "gitlab",
          host,
          externalId: id.toString(),
          name: username,
          token: box.lock(token),
          refreshToken: null,
          expiresAt: null,
        });
      } catch (error) {
        if (error instanceof SignInAgainError) {
          throw new RepoHostError("GitLab doesn't take this access token");
        }
        throw error;
      }
    },
    remove: (actor, id) => accounts.remove(actor.id, id),
    tokenOf: async (actor, provider, host) => {
      const row = await accounts.find(actor.id, provider, host);
      if (!row) {
        return undefined;
      }
      if (row.expiresAt && row.expiresAt.getTime() < Date.now() + SPARE) {
        return renew(row);
      }
      return opened(row.token);
    },
  };
}
