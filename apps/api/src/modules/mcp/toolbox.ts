import type { McpServer } from "@modelcontextprotocol/server";
import type { z } from "zod";
import { ToolProblem } from "./tool-problem.js";

interface ToolInfo<Input extends z.ZodObject> {
  title: string;
  description: string;
  input: Input;
  // How it changes something; a tool without it only reads.
  writes?: "adds" | "overwrites";
}

export interface Toolbox {
  add: <Input extends z.ZodObject>(
    name: string,
    info: ToolInfo<Input>,
    run: (input: z.output<Input>) => Promise<unknown>,
  ) => void;
}

interface ToolboxParts {
  server: McpServer;
  mayWrite: boolean;
  onError: (error: unknown) => void;
}

const asText = (text: string) => [{ type: "text" as const, text }];

export function createToolbox({ server, mayWrite, onError }: ToolboxParts): Toolbox {
  async function answer(work: () => Promise<unknown>) {
    try {
      return { content: asText(JSON.stringify(await work())) };
    } catch (error) {
      if (error instanceof ToolProblem) {
        return { content: asText(error.message), isError: true };
      }
      onError(error);
      return { content: asText("Something went wrong on the server"), isError: true };
    }
  }

  return {
    add: (name, { title, description, input, writes }, run) => {
      if (writes && !mayWrite) {
        return;
      }
      const annotations = {
        readOnlyHint: writes === undefined,
        destructiveHint: writes === "overwrites",
        openWorldHint: false,
      };
      // The library checks what comes in, but can't tell its type from here.
      const config = { title, description, inputSchema: input as z.ZodObject, annotations };
      server.registerTool(name, config, (values) =>
        answer(() => run(values as z.output<typeof input>)),
      );
    },
  };
}
