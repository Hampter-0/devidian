import type { CreatedApiToken } from "@devidian/shared";
import type { NotificationsFixture, TestUser } from "./notifications-fixture.js";

interface Answer {
  result?: {
    tools?: { name: string; annotations: object }[];
    content?: { text: string }[];
    isError?: boolean;
    instructions?: string;
  };
  error?: { message: string };
}

export async function makeToken(fixture: NotificationsFixture, actor: TestUser, access = "write") {
  const input = { name: "Assistant", access, days: 30 };
  return (await fixture.call(actor, "POST", "/api/api-tokens", input)).json<CreatedApiToken>()
    .secret;
}

// Talks to the server the way an assistant does.
export function mcpClient({ app }: NotificationsFixture, secret: string) {
  const send = (method: string, params: object = {}, headers: Record<string, string> = {}) =>
    app.inject({
      method: "POST",
      url: "/api/mcp",
      headers: {
        authorization: `Bearer ${secret}`,
        accept: "application/json, text/event-stream",
        ...headers,
      },
      payload: { jsonrpc: "2.0", id: 1, method, params },
    });

  function read(body: string) {
    const data = /^data: (.*)$/m.exec(body)?.[1] ?? body;
    return JSON.parse(data) as Answer;
  }

  async function call(name: string, input: object = {}) {
    const { result, error } = read((await send("tools/call", { name, arguments: input })).body);
    return { text: result?.content?.[0]?.text ?? error?.message ?? "", failed: !!result?.isError };
  }

  return {
    send,
    ask: async (method: string, params?: object) => read((await send(method, params)).body),
    // What a tool gives when it works, or the problem it tells about.
    use: async <T = Record<string, unknown>>(name: string, input?: object) => {
      const { text, failed } = await call(name, input);
      if (failed) {
        throw new Error(text);
      }
      return JSON.parse(text) as T;
    },
    problem: async (name: string, input?: object) => {
      const { text, failed } = await call(name, input);
      if (!failed) {
        throw new Error(`It worked: ${text}`);
      }
      return text;
    },
  };
}
