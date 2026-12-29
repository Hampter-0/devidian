import { z } from "zod";
import { GITHUB_TIMEOUT } from "./github-client.js";
import { SignInAgainError } from "./pull-host.js";

interface GithubSignIn {
  clientId: string;
  clientSecret: string;
}

const TOKEN_URL = "https://github.com/login/oauth/access_token";

const tokenSchema = z.object({
  access_token: z.string().min(1),
  // Not there when the app is set to give tokens that stay valid.
  expires_in: z.coerce.number().optional(),
  refresh_token: z.string().optional(),
});

async function askToken({ clientId, clientSecret }: GithubSignIn, input: Record<string, string>) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, ...input }),
    signal: AbortSignal.timeout(GITHUB_TIMEOUT),
  });
  if (response.status >= 500) {
    throw new Error(`GitHub answered with ${response.status.toString()}`);
  }
  // A code or token it doesn't take gets an error with status 200.
  const answer = tokenSchema.safeParse(await response.json());
  if (!answer.success) {
    throw new SignInAgainError();
  }
  const { access_token: token, expires_in: seconds, refresh_token: refreshToken } = answer.data;
  let expiresAt: Date | null = null;
  if (seconds !== undefined) {
    expiresAt = new Date(Date.now() + seconds * 1000);
  }
  return { token, refreshToken: refreshToken ?? null, expiresAt };
}

export function githubSignInUrl(clientId: string, redirectUri: string, state: string) {
  const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, state });
  return `https://github.com/login/oauth/authorize?${query.toString()}`;
}

export const tokenForCode = (app: GithubSignIn, code: string) => askToken(app, { code });

export const nextToken = (app: GithubSignIn, refreshToken: string) =>
  askToken(app, { grant_type: "refresh_token", refresh_token: refreshToken });
