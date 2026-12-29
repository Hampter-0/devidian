import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { goToPage } from "../../../lib/go-to-page.js";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import {
  fakeCodeAccount,
  fakePull,
  fakePullDetails,
  fakeRepository,
} from "../../../testing/fake-code.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeTask } from "../../../testing/fake-tasks.js";

vi.mock("../../../lib/go-to-page.js", () => ({ goToPage: vi.fn() }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
const seeds = fakeRepository("hampter/seeds");
const code = {
  repositories: [seeds],
  branches: [],
  pulls: [fakePull(seeds, 4, { title: "Feed it", branch: "dev-1-feed" })],
};
const place = `/projects/DEV/code/${seeds.id}/4`;
const comment = {
  id: "C_1",
  author: { name: "jane-doe", image: null },
  body: "Why nuts?",
  createdAt: new Date().toISOString(),
};
const thread = {
  id: "T_1",
  path: "feed.ts",
  side: "new" as const,
  line: 2,
  resolved: false,
  canResolve: true,
  comments: [comment],
};

function open(changes = {}, state = {}) {
  const api = installFakeApi({
    projects: [project],
    code: structuredClone(code),
    codeAccounts: [fakeCodeAccount],
    pullDetails: { 4: fakePullDetails(changes) },
    ...state,
  });
  renderApp(place);
  return api;
}

const click = (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
};
const write = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

describe("a pull request", () => {
  it("shows what is said and lets people answer", async () => {
    const remarks = [{ ...comment, id: "R_1", body: "Nice", verdict: "approved" as const }];
    const api = open({ remarks, threads: [thread] });

    expect(await screen.findByText("Feeds it twice a day", {}, slow)).toBeDefined();
    expect(screen.getByRole("heading", { name: /Feed it #4/ })).toBeDefined();
    expect(screen.getByText(/approved/)).toBeDefined();
    const talk = screen.getByRole("region", { name: "Comments on feed.ts:2" });
    fireEvent.click(within(talk).getByRole("button", { name: "Reply" }));
    write("Reply", "They are cheaper");
    fireEvent.click(within(talk).getByRole("button", { name: "Reply" }));
    await waitFor(() => {
      expect(within(talk).queryByLabelText("Reply")).toBeNull();
    });
    fireEvent.click(within(talk).getByRole("button", { name: "Resolve" }));
    write("Leave a comment", "Thanks");
    click("Comment");

    await waitFor(() => {
      expect(screen.getByLabelText<HTMLTextAreaElement>("Leave a comment").value).toBe("");
    });
    const sent = api.requests.filter(({ method }) => method === "POST").map(({ body }) => body);
    expect(sent).toEqual([
      { threadId: "T_1", body: "They are cheaper" },
      { threadId: "T_1", resolved: true },
      { body: "Thanks" },
    ]);
  });

  it("is reviewed with comments on lines, which stay until they are sent", async () => {
    const api = open({ threads: [thread] });

    fireEvent.click(await screen.findByRole("button", { name: "Changes (1)" }, slow));
    const file = screen.getByRole("region", { name: "feed.ts" });
    expect(within(file).getByText("Why nuts?")).toBeDefined();
    click("Comment on old line 2");
    write("Comment on this line", "Seeds were fine");
    click("Add to review");
    expect(await screen.findByText("Not sent yet")).toBeDefined();
    cleanup();
    renderApp(place);
    fireEvent.click(await screen.findByRole("button", { name: "Finish review (1)" }, slow));
    fireEvent.change(screen.getByLabelText("What do you think?"), {
      target: { value: "request_changes" },
    });
    click("Send review");
    expect(screen.getByRole("alert").textContent).toBe("Write something first");
    write("Comment", "Not yet");
    click("Send review");

    expect(await screen.findByRole("button", { name: "Review" }, slow)).toBeDefined();
    expect(api.requests.find(({ url }) => url.endsWith("/reviews"))?.body).toEqual({
      verdict: "request_changes",
      headSha: "a1b2c3",
      body: "Not yet",
      comments: [{ path: "feed.ts", side: "old", line: 2, body: "Seeds were fine" }],
    });
  });

  it("is merged the way someone picks", async () => {
    const api = open({ checks: [{ name: "test", state: "failed", url: null }] });

    fireEvent.click(await screen.findByRole("button", { name: "Merge" }, slow));
    const dialog = screen.getByRole("dialog", { name: "Merge into main" });
    expect(within(dialog).getByText("Not all checks have passed.")).toBeDefined();
    fireEvent.change(within(dialog).getByLabelText("How"), { target: { value: "merge" } });
    fireEvent.click(within(dialog).getByLabelText("Delete the branch dev-1-feed after it"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Merge" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(api.requests.find(({ url }) => url.endsWith("/merge"))?.body).toEqual({
      method: "merge",
      headSha: "a1b2c3",
      deletesBranch: false,
    });
  });

  it("says why it can't be merged", async () => {
    const problem = "It has conflicts";
    open({ merge: { allowed: false, problem, methods: ["merge"], canDeleteBranch: false } });

    expect(await screen.findByText(/It has conflicts/, {}, slow)).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Merge" }).disabled).toBe(true);
  });

  it("asks for an account first, and comes back from GitHub to the same page", async () => {
    const api = open({}, { codeAccounts: [] });

    const connect = await screen.findByRole("button", { name: /Connect my GitHub account/ }, slow);
    expect(screen.queryByText("Feeds it twice a day")).toBeNull();
    fireEvent.click(connect);

    await waitFor(() => {
      expect(goToPage).toHaveBeenCalledWith(
        "https://github.com/login/oauth/authorize?state=hampter",
      );
    });
    expect(api.requests.at(-1)?.body).toEqual({ next: place });
  });
});

describe("a branch for a task", () => {
  it("is named after the task", async () => {
    const tasks = [fakeTask("DEV", 1, "Feed the hampter")];
    const api = installFakeApi({
      projects: [project],
      tasks,
      code: structuredClone(code),
      codeAccounts: [fakeCodeAccount],
    });
    renderApp("/tasks/DEV-1");

    fireEvent.click(await screen.findByRole("button", { name: "Create branch" }, slow));
    const dialog = await screen.findByRole("dialog", { name: "Create a branch" });
    const name = await within(dialog).findByLabelText<HTMLInputElement>("Name");
    expect(name.value).toBe("dev-1-feed-the-hampter");
    fireEvent.change(name, { target: { value: "a b" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create branch" }));
    expect(within(dialog).getByText("Git doesn't take this name")).toBeDefined();
    fireEvent.change(name, { target: { value: "dev-1-feed" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create branch" }));

    const command = await screen.findByLabelText<HTMLInputElement>("Command");
    expect(command.value).toBe("git fetch && git switch dev-1-feed");
    expect(api.requests.find(({ url }) => url.endsWith("/branches"))?.body).toEqual({
      name: "dev-1-feed",
      from: "main",
    });
  });

  it("asks for a token of someone's own on GitLab", async () => {
    const lab = fakeRepository("hampter/seeds", {
      provider: "gitlab",
      url: "https://gitlab.com/hampter/seeds",
    });
    const api = installFakeApi({
      projects: [project],
      tasks: [fakeTask("DEV", 1, "Feed the hampter")],
      code: { repositories: [lab], branches: [], pulls: [] },
    });
    renderApp("/tasks/DEV-1");

    fireEvent.click(await screen.findByRole("button", { name: "Create branch" }, slow));
    const token = await screen.findByLabelText("Your access token");
    expect(screen.getByText(/It is sent to https:\/\/gitlab\.com\./)).toBeDefined();
    fireEvent.change(token, { target: { value: "glpat-john" } });
    click(/Connect my GitLab account/);

    expect(await screen.findByLabelText("Starts from")).toBeDefined();
    expect(api.requests.find(({ url }) => url.endsWith("/gitlab"))?.body).toEqual({
      repositoryId: lab.id,
      token: "glpat-john",
    });
  });
});

describe("accounts for code in the settings", () => {
  it("can be disconnected", async () => {
    installFakeApi({ codeAccounts: [fakeCodeAccount] });
    renderApp("/settings/account");

    fireEvent.click(await screen.findByRole("button", { name: "Disconnect john-doe" }, slow));

    await waitFor(() => {
      expect(screen.queryByText("john-doe")).toBeNull();
    });
  });

  it("say it when connecting GitHub didn't work", async () => {
    installFakeApi({});
    renderApp("/settings/account?github=failed");

    expect(await screen.findByText(/Your GitHub account isn't connected/, {}, slow)).toBeDefined();
  });
});
