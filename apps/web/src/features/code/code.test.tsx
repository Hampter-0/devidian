import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeBranch, fakeGithubApp, fakePull, fakeRepository } from "../../testing/fake-code.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSection } from "../../testing/fake-sections.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { openGithub } from "./open-github.js";

vi.mock("./open-github.js", () => ({ openGithub: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
const fill = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};
const pick = async (name: string, item: string) => {
  const button = await screen.findByRole("button", { name: `Actions for ${name}` }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
};

describe("the code of a project", () => {
  it("shows pull requests, branches and commits", async () => {
    const seeds = fakeRepository("hampter/seeds");
    const code = {
      repositories: [seeds],
      branches: [fakeBranch(seeds, "main"), fakeBranch(seeds, "dev-1-feed", ["DEV-1"])],
      pulls: [
        fakePull(seeds, 4, { title: "Feed it", review: "approved", tasks: ["DEV-1"] }),
        fakePull(seeds, 3, { title: "Clean up", state: "merged" }),
      ],
    };
    const commit = { sha: "a1b2c3d4e5", title: "Buy seeds", url: seeds.url, author: "John Doe" };
    const commits = [{ ...commit, committedAt: new Date().toISOString() }];
    installFakeApi({ projects: [project], code, commits });
    renderApp("/projects/DEV/code");

    const open = await screen.findByRole("list", { name: "Pull requests" }, slow);
    expect(within(open).getByRole("link", { name: "Feed it" })).toBeDefined();
    expect(within(open).getByText("Approved")).toBeDefined();
    expect(within(open).getByText("Checks passed")).toBeDefined();
    expect(within(open).getByRole("link", { name: "DEV-1" })).toBeDefined();
    expect(within(open).queryByText("Clean up")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Closed" }));
    expect(screen.getByRole("link", { name: "Clean up" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Branches" }));
    const branches = screen.getByRole("list", { name: "Branches" });
    expect(within(branches).getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Commits" }));
    expect(await screen.findByText("Buy seeds")).toBeDefined();
    expect(screen.getByText("a1b2c3d")).toBeDefined();
    expect(screen.getByLabelText<HTMLSelectElement>("Branch").value).toBe("main");
  });

  it("points to the settings without a repository", async () => {
    installFakeApi({ projects: [project] });
    renderApp("/projects/DEV/code");

    expect(await screen.findByText("No repository yet", {}, slow)).toBeDefined();
    expect(screen.getByRole("link", { name: "Connect one in the settings" })).toBeDefined();
  });

  it("says what is wrong with a repository", async () => {
    const seeds = fakeRepository("hampter/seeds", { problem: "The access token ran out" });
    installFakeApi({
      projects: [project],
      code: { repositories: [seeds], branches: [], pulls: [] },
    });
    renderApp("/projects/DEV/code");

    expect(
      await screen.findByText(/hampter\/seeds: The access token ran out/, {}, slow),
    ).toBeDefined();
  });
});

describe("the code of a task", () => {
  it("shows its pull request instead of the branch that belongs to it", async () => {
    const seeds = fakeRepository("hampter/seeds");
    const code = {
      repositories: [seeds],
      branches: [
        fakeBranch(seeds, "dev-1-feed", ["DEV-1"]),
        fakeBranch(seeds, "dev-1-water", ["DEV-1"]),
      ],
      pulls: [fakePull(seeds, 4, { title: "Feed it", branch: "dev-1-feed", tasks: ["DEV-1"] })],
    };
    const tasks = [fakeTask("DEV", 1, "Feed the hampter")];
    installFakeApi({ projects: [project], tasks, code });
    renderApp("/tasks/DEV-1");

    const section = await screen.findByRole("region", { name: "Code" }, slow);
    expect(within(section).getByRole("link", { name: "Feed it" })).toBeDefined();
    expect(within(section).getByRole("link", { name: "dev-1-water" })).toBeDefined();
    expect(within(section).queryByRole("link", { name: "dev-1-feed" })).toBeNull();
  });
});

describe("repositories in the settings of a project", () => {
  it("are connected from GitHub and move tasks along", async () => {
    const api = installFakeApi({
      projects: [project],
      sections: [fakeSection("DEV", "Review", 1)],
      githubApp: fakeGithubApp,
      githubRepositories: [{ externalId: "R_1", path: "hampter/seeds", private: true }],
    });
    renderApp("/projects/DEV/settings");
    fireEvent.click(await screen.findByRole("button", { name: "Connect a repository" }, slow));
    await screen.findByRole("option", { name: "hampter/seeds (private)" });
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(
      await screen.findByText("Pick a repository", { selector: "[role=alert]" }),
    ).toBeDefined();
    fill("Repository", "R_1");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    await pick("hampter/seeds", "Move tasks along");
    const section = api.sections[0]?.id ?? "";
    await screen.findByLabelText("When a pull request opens");
    fill("When a pull request opens", section);
    fireEvent.click(screen.getByLabelText("Complete the task when it is merged"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(api.code.repositories[0]).toMatchObject({
        startedSectionId: null,
        openedSectionId: section,
        completesTasks: false,
      });
    });

    await pick("hampter/seeds", "Disconnect");
    fireEvent.click(await screen.findByRole("button", { name: "Disconnect" }));
    await waitFor(() => {
      expect(api.code.repositories).toEqual([]);
    });
  });

  it("let a member connect GitLab with a token, but not GitHub", async () => {
    const api = installFakeApi({ role: "member", projects: [project], githubApp: fakeGithubApp });
    renderApp("/projects/DEV/settings");
    fireEvent.click(await screen.findByRole("button", { name: "Connect a repository" }, slow));
    expect(await screen.findByText(/Ask an owner or admin/)).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Connect" }).disabled).toBe(true);

    fill("Where is it?", "gitlab");
    fill("Address of the project", "https://gitlab.com/hampter/wheel");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(await screen.findByText("Fill in an access token")).toBeDefined();
    fill("Access token", "glpat-hampter");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(await screen.findByText("hampter/wheel", {}, slow)).toBeDefined();
    expect(api.requests.find(({ url }) => url.endsWith("/repositories"))?.body).toEqual({
      provider: "gitlab",
      url: "https://gitlab.com/hampter/wheel",
      token: "glpat-hampter",
    });
  });
});

describe("GitHub for the workspace", () => {
  it("is connected by going to GitHub with an app for an organisation", async () => {
    const api = installFakeApi();
    renderApp("/settings/integrations?github=failed");
    expect(await screen.findByText(/GitHub isn't connected/, {}, slow)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Connect GitHub" }));
    fill("Organisation (optional)", "not a name");
    fireEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));
    expect(await screen.findByText(/Use the name from the address/)).toBeDefined();
    fill("Organisation (optional)", "hampter-inc");
    fireEvent.click(screen.getByRole("button", { name: "Continue on GitHub" }));

    await waitFor(() => {
      expect(openGithub).toHaveBeenCalledOnce();
    });
    expect(api.requests.find(({ url }) => url.endsWith("/manifest"))?.body).toEqual({
      organization: "hampter-inc",
    });
  });

  it("is disconnected again, by admins only", async () => {
    installFakeApi({ githubApp: fakeGithubApp });
    renderApp("/settings/integrations");
    expect(
      await screen.findByText("Changes on GitHub show up right away.", {}, slow),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Disconnect" }));
    expect(await screen.findByRole("button", { name: "Connect GitHub" }, slow)).toBeDefined();

    cleanup();
    installFakeApi({ role: "member" });
    renderApp("/settings/integrations");
    expect(await screen.findByText("AI assistants and scripts", {}, slow)).toBeDefined();
    expect(screen.queryByRole("heading", { name: "GitHub" })).toBeNull();
  });
});
