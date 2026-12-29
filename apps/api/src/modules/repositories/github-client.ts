import { createSign } from "node:crypto";
import { z } from "zod";
import { RepoHostError } from "./repo-host.js";

export interface GithubKeys {
  clientId: string;
  privateKey: string;
}

export interface GithubClient {
  asApp: (path: string) => Promise<unknown>;
  asInstallation: (installationId: number, path: string) => Promise<unknown>;
  query: (installationId: number, query: string, variables: object) => Promise<unknown>;
}

const API = "https://api.github.com";
export const GITHUB_TIMEOUT = 20_000;
export const GITHUB_HEADERS = {
  accept: "application/vnd.github+json",
  "content-type": "application/json",
  "user-agent": "Devidian",
  "x-github-api-version": "2022-11-28",
};

const tokenSchema = z.object({ token: z.string(), expires_at: z.iso.datetime({ offset: true }) });
const answerSchema = z.object({
  data: z.unknown(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

// Good for a few minutes, and from a minute ago as clocks differ.
export function appToken({ clientId, privateKey }: GithubKeys, now = Date.now()) {
  const seconds = Math.floor(now / 1000);
  const claims = { iss: clientId, iat: seconds - 60, exp: seconds + 9 * 60 };
  const unsigned = `${base64({ alg: "RS256", typ: "JWT" })}.${base64(claims)}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(privateKey, "base64url");
  return `${unsigned}.${signature}`;
}

function problemFor(status: number) {
  if (status === 401) {
    return "GitHub doesn't know the app anymore. Remove it here and connect GitHub again.";
  }
  if (status === 404) {
    return "The app on GitHub can't see this repository anymore";
  }
  if (status === 403 || status === 429) {
    return "GitHub doesn't allow this now. It is tried again later.";
  }
  return `GitHub answered with ${status.toString()}`;
}

export async function askGithub(path: string, token: string | null, body?: object) {
  const init: RequestInit = {
    headers: GITHUB_HEADERS,
    signal: AbortSignal.timeout(GITHUB_TIMEOUT),
  };
  if (token) {
    init.headers = { ...GITHUB_HEADERS, authorization: `Bearer ${token}` };
  }
  if (body) {
    init.method = "POST";
    init.body = JSON.stringify(body);
  }
  const response = await fetch(`${API}${path}`, init);
  if (!response.ok) {
    throw new RepoHostError(problemFor(response.status));
  }
  return response.json();
}

export function createGithubClient(keys: GithubKeys): GithubClient {
  const tokens = new Map<number, { token: string; until: number }>();

  async function tokenFor(installationId: number) {
    const known = tokens.get(installationId);
    if (known && known.until > Date.now()) {
      return known.token;
    }
    const path = `/app/installations/${installationId.toString()}/access_tokens`;
    const { token, expires_at } = tokenSchema.parse(await askGithub(path, appToken(keys), {}));
    // They last an hour; this leaves time to use it.
    tokens.set(installationId, { token, until: new Date(expires_at).getTime() - 5 * 60_000 });
    return token;
  }

  return {
    asApp: (path) => askGithub(path, appToken(keys)),
    asInstallation: async (id, path) => askGithub(path, await tokenFor(id)),
    query: async (id, query, variables) => {
      const token = await tokenFor(id);
      const answer = answerSchema.parse(await askGithub("/graphql", token, { query, variables }));
      const [error] = answer.errors ?? [];
      if (error) {
        throw new RepoHostError(`GitHub says: ${error.message}`);
      }
      return answer.data;
    },
  };
}
