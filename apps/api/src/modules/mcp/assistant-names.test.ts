import { expect, test } from "vitest";
import { createAssistantNames } from "./assistant-names.js";

const hello = (name: string, title?: string) => ({
  method: "initialize",
  params: { clientInfo: { name, title } },
});
const call = { method: "tools/call" };

test("remembers by the token who said hello", () => {
  const names = createAssistantNames();
  const first = names.of({ token: "one", body: hello("cursor-vscode"), userAgent: "node" });
  expect(first.assistant).toEqual({ name: "Cursor", logo: "cursor" });
  names.of({ token: "two", body: hello("codex-mcp-client"), userAgent: undefined });
  expect(names.of({ token: "one", body: call, userAgent: "node" })).toEqual(first);
});

test("goes by the program when it never heard a name, and keeps names it doesn't know", () => {
  const names = createAssistantNames();
  const known = names.of({ token: "one", body: call, userAgent: "gemini-cli/1.0" });
  expect(known.assistant).toEqual({ name: "Gemini", logo: "google-gemini" });
  const unknown = names.of({ token: "two", body: call, userAgent: "node" });
  expect(unknown.assistant).toEqual({ name: "AI assistant", logo: null });
  const own = names.of({
    token: "three",
    body: hello("hampter-bot", "Hampter bot"),
    userAgent: "",
  });
  expect(own.assistant).toEqual({ name: "Hampter bot", logo: null });
});
