import { CANVAS_CODE_MAX, CANVAS_DIAGRAMS } from "@devidian/shared";
import { z } from "zod";
import type { CodeOf } from "../edit/code-changes.js";

const MARK = "devidian/diagram-parts";
const pieceSchema = z.object({
  kind: z.literal(MARK),
  diagram: z.enum(CANVAS_DIAGRAMS),
  code: z.string().max(CANVAS_CODE_MAX),
});

// Parts of a diagram on the clipboard.
export const pieceText = ({ code, diagram }: CodeOf) =>
  JSON.stringify({ kind: MARK, diagram, code });

export function pieceIn(text: string): CodeOf | undefined {
  try {
    return pieceSchema.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
}
