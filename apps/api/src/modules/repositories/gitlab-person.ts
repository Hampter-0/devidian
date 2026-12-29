import { z } from "zod";
import type { AskHost } from "./gitlab-host.js";
import { SignInAgainError } from "./pull-host.js";
import { RepoHostError } from "./repo-host.js";

const problemSchema = z.object({ message: z.unknown(), error: z.unknown() }).partial();
const userSchema = z.object({ id: z.number(), username: z.string() });

function reasonIn(text: string) {
  try {
    const { message, error } = problemSchema.parse(JSON.parse(text));
    const reason = message ?? error;
    if (typeof reason === "string") {
      return reason;
    }
    return JSON.stringify(reason ?? "");
  } catch {
    return "";
  }
}

// GitLab, asked by someone with a token of their own.
export function createGitlabPerson(ask: AskHost, host: string, token: string) {
  async function send(method: string, path: string, body?: object) {
    const headers = { "private-token": token, accept: "application/json" };
    const url = `${host}/api/v4${path}`;
    if (!body) {
      return ask({ method, url, headers });
    }
    return ask({ method, url, headers, body: JSON.stringify(body) });
  }

  async function call(method: string, path: string, body?: object): Promise<unknown> {
    const { status, text } = await send(method, path, body);
    if (status === 401) {
      throw new SignInAgainError();
    }
    if (status < 200 || status > 299) {
      const reason = reasonIn(text) || `it answered with ${status.toString()}`;
      throw new RepoHostError(`GitLab says: ${reason}`);
    }
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }

  return {
    call,
    // Undefined for what this GitLab doesn't have, or this person may not see.
    callIfThere: async (path: string) => {
      const { status, text } = await send("GET", path);
      if (status !== 200) {
        return undefined;
      }
      return JSON.parse(text) as unknown;
    },
    me: async () => userSchema.parse(await call("GET", "/user")),
  };
}

export type GitlabPerson = ReturnType<typeof createGitlabPerson>;
