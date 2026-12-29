import { z } from "zod";
import { GITHUB_HEADERS, GITHUB_TIMEOUT } from "./github-client.js";
import { SignInAgainError } from "./pull-host.js";
import { RepoHostError } from "./repo-host.js";

const API = "https://api.github.com";

const problemSchema = z.object({
  message: z.string().catch(""),
  errors: z
    .array(z.union([z.string(), z.object({ message: z.string().optional() })]))
    .optional()
    .catch(undefined),
});
const answerSchema = z.object({
  data: z.unknown(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

function reasonIn(text: string) {
  try {
    const { message, errors = [] } = problemSchema.parse(JSON.parse(text));
    const details = errors.map((error) => {
      if (typeof error === "string") {
        return error;
      }
      return error.message ?? "";
    });
    return [message, ...details].filter(Boolean).join(": ");
  } catch {
    return "";
  }
}

// GitHub, asked by someone with a token of their own.
export function createGithubPerson(token: string) {
  async function ask(method: string, path: string, body?: object): Promise<unknown> {
    const init: RequestInit = {
      method,
      headers: { ...GITHUB_HEADERS, authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(GITHUB_TIMEOUT),
    };
    if (body) {
      init.body = JSON.stringify(body);
    }
    const response = await fetch(`${API}${path}`, init);
    const text = await response.text();
    if (response.status === 401) {
      throw new SignInAgainError();
    }
    if (!response.ok) {
      const reason = reasonIn(text) || `it answered with ${response.status.toString()}`;
      throw new RepoHostError(`GitHub says: ${reason}`);
    }
    if (text === "") {
      return undefined;
    }
    return JSON.parse(text);
  }

  return {
    ask,
    query: async (query: string, variables: object) => {
      const { data, errors } = answerSchema.parse(
        await ask("POST", "/graphql", { query, variables }),
      );
      const [error] = errors ?? [];
      if (error) {
        throw new RepoHostError(`GitHub says: ${error.message}`);
      }
      return data;
    },
  };
}

export type GithubPerson = ReturnType<typeof createGithubPerson>;
