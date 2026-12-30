import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { squareIcon } from "./square-icon.js";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

vi.mock("./square-icon.js", () => ({ squareIcon: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("workspace branding", () => {
  it("shows the workspace name in the sidebar and the page title", async () => {
    installFakeApi();
    renderApp("/inbox");

    expect((await screen.findAllByText("Company", {}, slow)).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(document.title).toBe("Inbox - Company");
    });
  });

  it("renames the workspace from settings", async () => {
    installFakeApi();
    renderApp("/settings/workspace");

    const field = await screen.findByLabelText("Workspace name", {}, slow);
    fireEvent.change(field, { target: { value: "Hampter Inc" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Workspace name saved")).toBeDefined();
    expect(screen.getAllByText("Hampter Inc").length).toBeGreaterThan(0);
  });

  it("uploads a logo and shows it in the sidebar", async () => {
    const api = installFakeApi();
    renderApp("/settings/workspace");

    const input = await screen.findByLabelText("Logo", {}, slow);
    const file = new File(["png"], "logo.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      const logos = document.querySelectorAll('img[src="/api/workspace/logo/new-logo.png"]');
      expect(logos.length).toBeGreaterThan(0);
    });
    expect(api.requests.some(({ url }) => url === "/api/workspace/logo")).toBe(true);
  });

  it("refuses files that are not images before uploading", async () => {
    const api = installFakeApi();
    renderApp("/settings/workspace");

    const input = await screen.findByLabelText("Logo", {}, slow);
    const file = new File(["hi"], "notes.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [file] } });

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Use a PNG, JPG, WebP or SVG image.",
    );
    expect(api.requests.some(({ url }) => url === "/api/workspace/logo")).toBe(false);
  });

  it("makes a square icon for the browser tab", async () => {
    vi.mocked(squareIcon).mockResolvedValue(new Blob(["square"], { type: "image/png" }));
    document.head.innerHTML =
      '<link rel="icon" href="/favicon.ico" /><link rel="icon" href="/a" />';
    const api = installFakeApi();
    renderApp("/settings/workspace");

    const input = await screen.findByLabelText("Icon", {}, slow);
    const file = new File(["jpg"], "icon.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      const icons = [...document.head.querySelectorAll('link[rel="icon"]')];
      expect(icons.map((icon) => icon.getAttribute("href"))).toEqual([
        "/api/workspace/icon/new-logo.png",
      ]);
    });
    expect(api.requests.find(({ url }) => url === "/api/workspace/icon")?.body).toHaveProperty(
      "size",
      6,
    );
  });

  it("uses an accent colour everywhere, and goes back to the usual one", async () => {
    const api = installFakeApi();
    renderApp("/settings/workspace");
    const shade = () => document.documentElement.style.getPropertyValue("--color-obsidian-500");

    fireEvent.click(await screen.findByRole("button", { name: "Accent colour" }, slow));
    fireEvent.change(screen.getByLabelText("Hex colour"), { target: { value: "#e11d48" } });
    fireEvent.click(screen.getByText("Save colour"));
    await waitFor(() => {
      expect(shade()).toBe("#e11d48");
    });
    fireEvent.click(await screen.findByText("Reset"));

    await waitFor(() => {
      expect(shade()).toBe("#7c5cff");
    });
    expect(api.workspace.accent).toBeNull();
  });

  it("hides workspace settings from members", async () => {
    installFakeApi({ role: "member" });
    renderApp("/settings/workspace");

    expect(await screen.findByRole("link", { name: "Account" }, slow)).toBeDefined();
    expect(screen.queryByRole("link", { name: "Workspace" })).toBeNull();
    expect(screen.queryByLabelText("Workspace name")).toBeNull();
  });
});

describe("the backups", () => {
  it("say when the last one was made, and can be started", async () => {
    const api = installFakeApi();
    renderApp("/settings/workspace");
    expect(await screen.findByText("No backup yet", {}, slow)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Back up now" }));
    expect(await screen.findByText("Making a backup…")).toBeDefined();
    const last = { madeAt: new Date().toISOString(), bytes: 5 * 1024 * 1024 };
    api.backups = { ...api.backups, running: false, last, count: 1 };
    expect(await screen.findByText(/Last backup just now, 5 MB/, {}, slow)).toBeDefined();
  });

  it("warn when they go wrong or can't be made", async () => {
    const api = installFakeApi();
    api.backups.failedAt = new Date().toISOString();
    api.backups.state = "no-program";
    renderApp("/settings/workspace");
    expect(await screen.findByText(/went wrong/, {}, slow)).toBeDefined();
    expect(screen.getByText(/doesn't have the program pg_dump/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Back up now" })).toBeNull();
  });
});
