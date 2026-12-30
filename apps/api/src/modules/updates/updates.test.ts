import type { UpdateChannel } from "@devidian/shared";
import { describe, expect, it, vi } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";
import { titleOfCommit, titlesInNotes } from "./change-titles.js";
import { createUpdatesService } from "./updates.service.js";

const COMMIT = "a".repeat(40);
const NEWER = "b".repeat(40);
const URL = "https://github.com/Hampter-0/devidian";

function release(version: string, body: string, extra: object = {}) {
  return {
    tag_name: `v${version}`,
    html_url: `${URL}/releases/tag/v${version}`,
    body,
    draft: false,
    prerelease: false,
    published_at: "2026-12-23T14:37:55Z",
    ...extra,
  };
}

function commit(sha: string, message: string) {
  const committer = { date: "2026-12-30T17:06:55Z" };
  return { sha, html_url: `${URL}/commit/${sha}`, commit: { message, committer } };
}

function service(answer: unknown, channel: UpdateChannel = "release", version = "0.9.0") {
  const ask = vi.fn(() => Promise.resolve(answer));
  const onError = vi.fn();
  const known = { release: undefined, source: undefined, main: COMMIT }[channel];
  const updates = createUpdatesService({ channel, version, commit: known, ask, onError });
  return { updates, ask, onError };
}

describe("updates of releases", () => {
  it("are found by version, with what is new in each", async () => {
    const { updates, ask } = service([
      release("0.9.0", "* old hay ([#1](x)) ([abc](x))"),
      release("0.10.0", "### Features\n\n* **wheel:** add a wheel ([#3](x)) ([abc](x))"),
      release("0.9.1", "* fix the hay ([#2](x)) ([abc](x))"),
      release("2.0.0", "* a draft", { draft: true }),
      release("1.0.0", "* a preview", { prerelease: true }),
    ]);
    expect(updates.status()).toMatchObject({ installed: "0.9.0", latest: null, checkedAt: null });
    expect(ask).not.toHaveBeenCalled();
    expect(await updates.check()).toMatchObject({
      latest: { name: "0.10.0", url: `${URL}/releases/tag/v0.10.0` },
      isNew: true,
      changes: ["Add a wheel", "Fix the hay"],
      problem: null,
    });
  });

  it("say when there is nothing new", async () => {
    const { updates } = service([release("0.9.0", "* old hay")], "source");
    expect(await updates.check()).toMatchObject({ isNew: false, changes: [] });
    expect(await service([]).updates.check()).toMatchObject({ isNew: false, latest: null });
  });

  it("ask GitHub at most once a minute", async () => {
    const { updates, ask } = service([]);
    const now = new Date();
    await updates.check(now);
    await updates.check(new Date(now.getTime() + 30_000));
    expect(ask).toHaveBeenCalledTimes(1);
    await updates.check(new Date(now.getTime() + 61_000));
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("keep what they knew when GitHub can't be reached", async () => {
    const { updates, ask, onError } = service([release("1.0.0", "")]);
    const now = new Date();
    await updates.check(now);
    ask.mockRejectedValueOnce(new Error("GitHub answered with 403"));
    const after = await updates.check(new Date(now.getTime() + 61_000));
    expect(after.latest?.name).toBe("1.0.0");
    expect(after.problem).toMatch(/Could not ask GitHub/);
    expect(onError).toHaveBeenCalledOnce();
  });
});

describe("updates of main", () => {
  it("are the commits since the installed one, the newest first", async () => {
    const { updates, ask } = service(
      {
        base_commit: commit(COMMIT, "feat: old hay"),
        commits: [
          commit("c".repeat(40), "feat(wheel): add a wheel (#7)\n\nWith details"),
          commit("d".repeat(40), "ci: test the wheel (#8)"),
          commit(NEWER, "fix: oil the wheel (#9)"),
        ],
      },
      "main",
    );
    expect(await updates.check()).toMatchObject({
      installed: "0.9.0 - main aaaaaaa",
      latest: { name: "main bbbbbbb", url: `${URL}/commit/${NEWER}` },
      isNew: true,
      changes: ["Oil the wheel", "Add a wheel"],
    });
    expect(ask).toHaveBeenCalledWith(`/compare/${COMMIT}...main`);
  });

  it("know the installed one is the newest", async () => {
    const answer = { base_commit: commit(COMMIT, "feat: hay"), commits: [] };
    expect(await service(answer, "main").updates.check()).toMatchObject({
      latest: { name: "main aaaaaaa" },
      isNew: false,
    });
  });
});

describe("titles of changes", () => {
  it("leave out numbers, scopes and changes nobody notices", () => {
    expect(titlesInNotes("## [1.0.0](x)\r\n\r\n* add hay ([#5](x)) ([abc](x))\r\n")).toEqual([
      "Add hay",
    ]);
    expect(titleOfCommit("feat!: new hay")).toBe("New hay");
    expect(titleOfCommit("chore: tidy up (#4)")).toBeUndefined();
  });
});

describe("the updates page", () => {
  it("is only for admins", async () => {
    const { updates } = service([release("1.0.0", "")]);
    const server = await createTestServer({ updates });
    const { app } = server;
    const admin = await addUser(server, "Jane Doe", "admin");
    const member = await addUser(server, "John Doe", "member");
    const post = (cookie: string) =>
      app.inject({ method: "POST", url: "/api/updates/check", headers: { cookie } });
    expect((await app.inject("/api/updates")).statusCode).toBe(401);
    expect((await post(member.cookie)).statusCode).toBe(403);
    expect((await post(admin.cookie)).json()).toMatchObject({ latest: { name: "1.0.0" } });
    await app.close();
  });
});
