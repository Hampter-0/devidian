import { createHash, randomUUID } from "node:crypto";
import type { LiveVisitor } from "@devidian/shared";
import { z } from "zod";

type Assistant = NonNullable<LiveVisitor["assistant"]>;

interface KnownAssistant extends Assistant {
  called: RegExp;
}

// How assistants name themselves, and the logo that goes with it.
const KNOWN: KnownAssistant[] = [
  { called: /claude|anthropic/i, name: "Claude", logo: "claude" },
  { called: /codex/i, name: "Codex", logo: "openai" },
  { called: /chatgpt|openai/i, name: "ChatGPT", logo: "openai" },
  { called: /cursor/i, name: "Cursor", logo: "cursor" },
  { called: /gemini/i, name: "Gemini", logo: "google-gemini" },
  { called: /copilot/i, name: "Copilot", logo: "github-copilot" },
  { called: /visual studio code|vscode/i, name: "VS Code", logo: "visual-studio-code" },
  { called: /mistral|le-?chat/i, name: "Mistral", logo: "mistral-ai" },
  { called: /perplexity/i, name: "Perplexity", logo: "perplexity" },
  { called: /jetbrains/i, name: "JetBrains", logo: "jetbrains" },
  { called: /^zed/i, name: "Zed", logo: "zed" },
];

const NAME_MAX = 40;
const REMEMBERED_MAX = 1000;

const helloSchema = z.object({
  method: z.literal("initialize"),
  params: z.object({ clientInfo: z.object({ name: z.string(), title: z.string().optional() }) }),
});

function assistantCalled(name: string): Assistant {
  const known = KNOWN.find(({ called }) => called.test(name));
  if (known) {
    return { name: known.name, logo: known.logo };
  }
  return { name: name.trim().slice(0, NAME_MAX) || "AI assistant", logo: null };
}

interface Asked {
  token: string;
  body: unknown;
  userAgent: string | undefined;
}

// They only say who they are when they connect, so that is remembered by their token.
export function createAssistantNames() {
  const remembered = new Map<string, { id: string; assistant?: Assistant }>();

  function entryOf(token: string) {
    const key = createHash("sha256").update(token).digest("hex");
    const entry = remembered.get(key) ?? { id: `assistant:${randomUUID()}` };
    // At the end again, so the one that was away longest is forgotten first.
    remembered.delete(key);
    remembered.set(key, entry);
    const [oldest] = remembered.keys();
    if (oldest && remembered.size > REMEMBERED_MAX) {
      remembered.delete(oldest);
    }
    return entry;
  }

  return {
    of: ({ token, body, userAgent = "" }: Asked) => {
      const entry = entryOf(token);
      const hello = helloSchema.safeParse(body);
      if (hello.success) {
        const { name, title } = hello.data.params.clientInfo;
        entry.assistant = assistantCalled(title ?? name);
      }
      const known = KNOWN.some(({ called }) => called.test(userAgent));
      const fallback = assistantCalled((known && userAgent) || "");
      return { id: entry.id, assistant: entry.assistant ?? fallback };
    },
  };
}
