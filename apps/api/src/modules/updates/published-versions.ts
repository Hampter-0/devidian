import type { Updates } from "@devidian/shared";
import { z } from "zod";
import { titleOfCommit, titlesInNotes } from "./change-titles.js";
import { compareVersions } from "./version-order.js";

export type AskGithub = (path: string) => Promise<unknown>;
export type Published = Pick<Updates, "latest" | "isNew" | "changes">;

const date = z.iso.datetime().transform((text) => new Date(text).toISOString());

const releasesSchema = z.array(
  z.object({
    tag_name: z.string(),
    html_url: z.url(),
    body: z.string().nullable(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    published_at: date.nullable(),
  }),
);

const commitSchema = z.object({
  sha: z.string(),
  html_url: z.url(),
  commit: z.object({ message: z.string(), committer: z.object({ date }) }),
});

const comparisonSchema = z.object({
  base_commit: commitSchema,
  commits: z.array(commitSchema),
});

export const mainName = (commit: string) => `main ${commit.slice(0, 7)}`;

export async function newestRelease(ask: AskGithub, installed: string): Promise<Published> {
  const releases = releasesSchema
    .parse(await ask("/releases?per_page=100"))
    .filter(({ draft, prerelease }) => !draft && !prerelease)
    .sort((a, b) => compareVersions(b.tag_name, a.tag_name));
  const newer = releases.filter(({ tag_name }) => compareVersions(tag_name, installed) > 0);
  const [release] = releases;
  if (!release?.published_at) {
    return { latest: null, isNew: false, changes: [] };
  }
  return {
    latest: {
      name: release.tag_name.replace(/^v/, ""),
      madeAt: release.published_at,
      url: release.html_url,
    },
    isNew: newer.length > 0,
    changes: newer.flatMap(({ body }) => titlesInNotes(body ?? "")),
  };
}

export async function newestOnMain(ask: AskGithub, installed: string): Promise<Published> {
  const { base_commit, commits } = comparisonSchema.parse(
    await ask(`/compare/${installed}...main`),
  );
  const newest = commits.at(-1) ?? base_commit;
  return {
    latest: {
      name: mainName(newest.sha),
      madeAt: newest.commit.committer.date,
      url: newest.html_url,
    },
    isNew: commits.length > 0,
    changes: commits
      .map(({ commit }) => titleOfCommit(commit.message))
      .filter((title) => title !== undefined)
      .reverse(),
  };
}
