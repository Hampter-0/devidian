import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { z } from "zod";
import { ToolProblem } from "./tool-problem.js";

type Method = "GET" | "POST" | "PATCH" | "PUT";

export interface ApiClient {
  get: <T extends z.ZodType>(schema: T, url: string) => Promise<z.output<T>>;
  send: <T extends z.ZodType>(
    schema: T,
    method: Exclude<Method, "GET">,
    url: string,
    body: object,
  ) => Promise<z.output<T>>;
}

const messageSchema = z.object({ message: z.string() });

function bodyOf(response: LightMyRequestResponse) {
  if (response.body === "") {
    return undefined;
  }
  return response.json<unknown>();
}

// The tools go through the API itself, so whoever has the token gets the same rules, checks and
// notifications as everywhere else, and open pages see what changed.
export function createApiClient(
  app: FastifyInstance,
  token: string,
  onDone: (url: string, answer: unknown, sent?: object) => void,
): ApiClient {
  async function call(method: Method, url: string, payload?: object) {
    const headers = { authorization: `Bearer ${token}` };
    const response = await app.inject({ method, url, headers, payload });
    if (response.statusCode >= 500) {
      throw new Error(`${method} ${url} answered ${String(response.statusCode)}`);
    }
    if (response.statusCode >= 400) {
      const body = messageSchema.safeParse(response.json());
      throw new ToolProblem(body.data?.message ?? "That didn't work");
    }
    const answer = bodyOf(response);
    onDone(url, answer, payload);
    return answer;
  }

  return {
    get: async (schema, url) => schema.parse(await call("GET", url)),
    send: async (schema, method, url, body) => schema.parse(await call(method, url, body)),
  };
}
