import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(cleanup);

const pressed = (name: string) =>
  screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true";

async function openSettings(url = "/settings/notifications") {
  renderApp(url);
  await screen.findByRole("region", { name: "Reminders" }, slow);
}

describe("notification settings", () => {
  it("save every change and go back to the workspace settings", async () => {
    const api = installFakeApi();
    await openSettings();
    const reset = screen.getByRole("button", { name: "Use the workspace settings" });
    expect(reset).toHaveProperty("disabled", true);
    expect(pressed("By email for Comments")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "By email for Comments" }));
    expect(pressed("By email for Comments")).toBe(false);
    await waitFor(() => {
      expect(api.notificationChanges.own.channels?.commented).toEqual({
        app: true,
        email: false,
        push: true,
      });
    });
    fireEvent.change(screen.getByLabelText("Time of day for reminders"), {
      target: { value: "07:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Saturday" }));
    await waitFor(() => {
      expect(api.notificationChanges.own).toMatchObject({
        reminderTime: "07:30",
        quiet: { daysOff: [5] },
      });
    });

    fireEvent.click(reset);
    await waitFor(() => {
      expect(pressed("By email for Comments")).toBe(true);
    });
    expect(api.notificationChanges.own).toEqual({});
  });

  it("add a moment of your own", async () => {
    const api = installFakeApi();
    await openSettings();
    fireEvent.keyDown(screen.getByRole("button", { name: "Add a moment" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Custom…" }));
    const form = within(await screen.findByRole("group", { name: "Custom reminder" }));
    fireEvent.change(form.getByLabelText("How many"), { target: { value: "1" } });
    expect(form.getByRole("button", { name: "Add" })).toHaveProperty("disabled", true);
    fireEvent.change(form.getByLabelText("How many"), { target: { value: "5" } });
    fireEvent.click(form.getByRole("button", { name: "Add" }));
    const list = within(screen.getByRole("list", { name: "Reminders" }));
    expect(list.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "5 days before",
      "1 day before",
      "On the due date",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Remove 1 day before" }));
    await waitFor(() => {
      expect(api.notificationChanges.own.reminders?.map(({ amount }) => amount)).toEqual([5, 0]);
    });
  });

  it("have a workspace default for admins only", async () => {
    const api = installFakeApi();
    await openSettings("/settings/notifications?for=workspace");
    fireEvent.click(screen.getByRole("switch", { name: /Notifications by email/ }));
    await waitFor(() => {
      expect(api.notificationChanges).toEqual({
        own: {},
        workspace: { email: false, channels: {} },
      });
    });
    cleanup();

    installFakeApi({ role: "member" });
    await openSettings("/settings/notifications?for=workspace");
    expect(screen.queryByRole("link", { name: "Workspace default" })).toBeNull();
    expect(screen.getByRole("button", { name: "Use the workspace settings" })).toBeDefined();
  });

  it("say so when the server can't send email", async () => {
    installFakeApi({ mail: false });
    await openSettings();
    expect(screen.getByText(/can't send email yet/)).toBeDefined();
    expect(screen.getByRole("button", { name: "By email for Mentions" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});

describe("unsubscribing", () => {
  it("works from the link in an email without signing in", async () => {
    const api = installFakeApi({ signedIn: false });
    renderApp("/unsubscribe?token=valid&kind=commented");
    await screen.findByRole("heading", { name: "Stop emails about comments?" }, slow);
    expect(api.requests.some(({ url }) => url.startsWith("/api/unsubscribe"))).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Stop these emails" }));
    expect(await screen.findByText(/you won't get these emails anymore/)).toBeDefined();
    expect(api.requests.at(-1)).toMatchObject({
      url: "/api/unsubscribe?token=valid&kind=commented",
      method: "POST",
    });
  });

  it("says when a link isn't valid", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/unsubscribe?token=nope");
    fireEvent.click(await screen.findByRole("button", { name: "Stop these emails" }, slow));
    expect(await screen.findByRole("alert")).toBeDefined();
  });
});
