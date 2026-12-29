export type PatchSide = "old" | "new";

export interface PatchLine {
  kind: "added" | "removed" | "same" | "gap";
  text: string;
  // Its numbers in the file before and after; null where it isn't there.
  oldLine: number | null;
  newLine: number | null;
}

const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/;

// The changes of one file as git writes them, without the names at the top.
export function parsePatch(patch: string): PatchLine[] {
  const lines: PatchLine[] = [];
  let oldLine = 0;
  let newLine = 0;
  for (const line of patch.replace(/\n$/, "").split("\n")) {
    const hunk = HUNK.exec(line);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      lines.push({ kind: "gap", text: hunk[3] ?? "", oldLine: null, newLine: null });
      continue;
    }
    const text = line.slice(1);
    if (line.startsWith("+")) {
      lines.push({ kind: "added", text, oldLine: null, newLine });
      newLine += 1;
    } else if (line.startsWith("-")) {
      lines.push({ kind: "removed", text, oldLine, newLine: null });
      oldLine += 1;
    } else if (!line.startsWith("\\")) {
      lines.push({ kind: "same", text, oldLine, newLine });
      oldLine += 1;
      newLine += 1;
    }
  }
  return lines;
}

// The line someone means with a number on one side of the changes.
export function patchLineAt(lines: PatchLine[], side: PatchSide, line: number) {
  if (side === "old") {
    return lines.find(({ oldLine }) => oldLine === line);
  }
  return lines.find(({ newLine }) => newLine === line);
}
