import { expect, it } from "vitest";
import { parsePatch, patchLineAt } from "./patch.js";

const PATCH = `@@ -1,3 +1,3 @@ function feed()
 const bowl = 1;
-give(seeds);
+give(nuts);
 done();
@@ -20 +20,2 @@
 // the end
+// really
\\ No newline at end of file
`;

it("numbers the lines of both sides", () => {
  const lines = parsePatch(PATCH);

  expect(lines.map(({ kind, oldLine, newLine }) => [kind, oldLine, newLine])).toEqual([
    ["gap", null, null],
    ["same", 1, 1],
    ["removed", 2, null],
    ["added", null, 2],
    ["same", 3, 3],
    ["gap", null, null],
    ["same", 20, 20],
    ["added", null, 21],
  ]);
  expect(lines[0]?.text).toBe("function feed()");
});

it("finds a line by its number on one side", () => {
  const lines = parsePatch(PATCH);

  expect(patchLineAt(lines, "old", 2)?.text).toBe("give(seeds);");
  expect(patchLineAt(lines, "new", 2)?.text).toBe("give(nuts);");
  expect(patchLineAt(lines, "new", 9)).toBeUndefined();
});
