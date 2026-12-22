import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("profile settings", () => {
  it("renames you and updates the user menu", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    fireEvent.change(await screen.findByLabelText("Name", {}, slow), {
      target: { value: "Hampter" },
    });
    fireEvent.change(screen.getByLabelText("Time zone"), {
      target: { value: "Europe/Amsterdam" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Profile saved")).toBeDefined();
    expect(api.profile).toMatchObject({ name: "Hampter", timezone: "Europe/Amsterdam" });
    const sidebar = screen.getAllByRole("complementary")[0];
    expect(await within(sidebar ?? document.body).findByText("Hampter")).toBeDefined();
  });

  it("sends no time zone when left on automatic", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    fireEvent.click(await screen.findByRole("button", { name: "Save" }, slow));

    await waitFor(() => {
      const request = api.requests.find((r) => r.url === "/api/account/profile");
      expect(request?.body).toEqual({ name: "Jane Doe", timezone: null });
    });
  });

  it("uploads and removes a photo", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    const file = new File(["png"], "me.png", { type: "image/png" });
    fireEvent.change(await screen.findByLabelText("Photo", {}, slow), {
      target: { files: [file] },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(api.profile.image).toBeNull();
    });
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });

  it("refuses an SVG photo before uploading", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    const file = new File(["<svg/>"], "me.svg", { type: "image/svg+xml" });
    fireEvent.change(await screen.findByLabelText("Photo", {}, slow), {
      target: { files: [file] },
    });

    expect((await screen.findByRole("alert")).textContent).toBe("Use a PNG, JPG or WebP image.");
    expect(api.requests.some((r) => r.url === "/api/account/avatar")).toBe(false);
  });
});
