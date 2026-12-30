import { GITHUB_HEADERS } from "../repositories/github-client.js";

const REPOSITORY = "https://api.github.com/repos/Hampter-0/devidian";
const TIMEOUT = 10_000;

export async function askRepository(path: string): Promise<unknown> {
  const response = await fetch(`${REPOSITORY}${path}`, {
    headers: GITHUB_HEADERS,
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) {
    throw new Error(`GitHub answered with ${response.status.toString()}`);
  }
  return response.json();
}
