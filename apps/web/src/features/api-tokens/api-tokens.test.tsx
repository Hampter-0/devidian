import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeApiToken, FAKE_TOKEN_SECRET } from "../../testing/fake-api-tokens.js";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const PAGE = "/settings/integrations";

describe("API tokens", () => {
  it("are made by any member and shown once, ready for an assistant", async () => {
    const api = installFakeApi({ role: "member" });
    renderApp(PAGE);
    fireEvent.click(await screen.findByRole("button", { name: "New token" }, slow));
    fireEvent.click(await screen.findByRole("button", { name: "Make token" }));
    expect(await screen.findByText("Give the token a name")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Hampter helper" } });
    fireEvent.change(screen.getByLabelText("What it can do"), { target: { value: "read" } });
    fireEvent.change(screen.getByLabelText("Works for"), { target: { value: "forever" } });
    fireEvent.click(screen.getByRole("button", { name: "Make token" }));

    const token = await screen.findByLabelText<HTMLInputElement>("Token", {}, slow);
    expect(token.value).toBe(FAKE_TOKEN_SECRET);
    const config = screen.getByLabelText<HTMLInputElement>("Settings file").value;
    expect(config).toContain(`Bearer ${FAKE_TOKEN_SECRET}`);
    expect(config).toContain("/api/mcp");
    fireEvent.click(screen.getByRole("button", { name: "I copied it" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    const list = await screen.findByRole("list", { name: "API tokens" });
    expect(within(list).getByText("Hampter helper")).toBeDefined();
    expect(within(list).getByText("Read only")).toBeDefined();
    expect(within(list).getByText("dvd_…1234 - Never used")).toBeDefined();
    expect(within(list).getByText("Keeps working")).toBeDefined();
    expect(api.apiTokens).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "Webhooks" })).toBeNull();
  });

  it("show when they are over, and can be deleted", async () => {
    const expiresAt = "2026-01-31T12:00:00.000Z";
    const lastUsedAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const api = installFakeApi({
      apiTokens: [fakeApiToken("Old script", { expiresAt, lastUsedAt })],
    });
    renderApp(PAGE);
    expect(await screen.findByText("Expired", {}, slow)).toBeDefined();
    expect(screen.getByText("Stopped working on 31 Jan 2026")).toBeDefined();
    expect(screen.getByText("dvd_…1234 - Last used 2 hours ago")).toBeDefined();
    expect(screen.getByRole("heading", { name: "Webhooks" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Delete Old script" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(screen.queryByText("Old script")).toBeNull();
    });
    expect(api.apiTokens).toEqual([]);
  });

  it("aren't there for guests", async () => {
    installFakeApi({ role: "guest" });
    renderApp(PAGE);
    expect(await screen.findByText("Where you're signed in", {}, slow)).toBeDefined();
    expect(screen.queryByRole("link", { name: "Integrations" })).toBeNull();
  });
});
