import { expect, it } from "vitest";
import { branchNameFor, connectGithubAccountSchema, createBranchSchema } from "./pulls.js";

it("names a branch after a task", () => {
  expect(branchNameFor("DEV-42", "Feed the hampter: très fast!")).toBe(
    "dev-42-feed-the-hampter-tres-fast",
  );
  expect(branchNameFor("DEV-42", "日本")).toBe("dev-42");
  expect(branchNameFor("DEV-42", "a".repeat(80))).toHaveLength(57);
});

it("only takes names git takes", () => {
  const takes = (name: string) => createBranchSchema.safeParse({ name, from: "main" }).success;

  expect(["feat/dev-1", "dev-1.2", "a@b"].map(takes)).toEqual([true, true, true]);
  const wrong = ["", "a b", "a..b", "-a", "a/", "a.lock", "a:b", "a//b", "/a", "a@{b", "a\u0007"];
  expect(wrong.filter(takes)).toEqual([]);
});

it("only goes on to a page of this server", () => {
  const takes = (next: string) => connectGithubAccountSchema.safeParse({ next }).success;

  expect(takes("/projects/DEV/code")).toBe(true);
  expect(["//example.com", "/\\example.com", "https://example.com"].filter(takes)).toEqual([]);
});
