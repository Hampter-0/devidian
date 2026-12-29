import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeDelivery, fakeWebhook } from "../../testing/fake-webhooks.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const fill = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};
const save = () => {
  fireEvent.click(screen.getByRole("button", { name: "Save webhook" }));
};
const pick = async (name: string, item: string) => {
  const button = await screen.findByRole("button", { name: `Actions for ${name}` }, slow);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
};

describe("webhooks", () => {
  it("are added for the workspace, with what the chat needs", async () => {
    const api = installFakeApi();
    renderApp("/settings/integrations");
    fireEvent.click(await screen.findByRole("button", { name: "New webhook" }, slow));
    expect(await screen.findByText(/make an app with an incoming webhook/)).toBeDefined();
    fill("Send to", "discord");
    expect(screen.getByText(/Copy URL/)).toBeDefined();
    save();
    expect(await screen.findByText("Give the webhook a name")).toBeDefined();
    expect(screen.getByText("Use an address that starts with https://")).toBeDefined();
    fill("Name", "#hampters");
    fill("Address", "https://discord.com/api/webhooks/1/secret");
    fireEvent.click(screen.getByLabelText("Sprint started"));
    save();
    const list = await screen.findByRole("list", { name: "Webhooks" }, slow);
    expect(within(list).getByText("Discord · discord.com · by Jane Doe")).toBeDefined();
    expect(within(list).getByText("Nothing sent yet")).toBeDefined();
    expect(api.webhooks[""]?.[0]?.events).toEqual([
      "task.created",
      "task.completed",
      "comment.added",
      "sprint.started",
    ]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("show the secret once for a program, in the settings of a project", async () => {
    const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
    const api = installFakeApi({ role: "member", projects: [project] });
    renderApp("/projects/DEV/settings");
    fireEvent.click(await screen.findByRole("button", { name: "New webhook" }, slow));
    fill("Send to", "json");
    fill("Name", "Builds");
    fill("Address", "https://example.com/hook");
    save();
    const secret = await screen.findByLabelText<HTMLInputElement>("Signing secret");
    expect(secret.value).toBe("whsec_hampter");
    fireEvent.click(screen.getByRole("button", { name: "I copied it" }));
    expect(api.webhooks.DEV).toHaveLength(1);
    await pick("Builds", "New secret");
    expect(await screen.findByLabelText("Signing secret")).toBeDefined();
  });

  it("are changed, turned off and deleted", async () => {
    const webhook = fakeWebhook("News", { last: { ok: false, at: new Date().toISOString() } });
    const api = installFakeApi({ webhooks: { "": [webhook] } });
    renderApp("/settings/integrations");
    expect(await screen.findByText("Went wrong just now", undefined, slow)).toBeDefined();
    await pick("News", "Edit");
    expect((await screen.findByLabelText<HTMLInputElement>("Address")).value).toBe("");
    fill("Name", "Hampter news");
    save();
    expect(await screen.findByText("Hampter news", undefined, slow)).toBeDefined();
    const sent = api.requests.find(({ method }) => method === "PATCH");
    expect(sent?.body).toEqual({ name: "Hampter news", kind: "slack", events: ["task.created"] });
    fireEvent.click(screen.getByRole("switch", { name: "Turn Hampter news on" }));
    expect(await screen.findByText("Turned off")).toBeDefined();
    await pick("Hampter news", "Delete");
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(screen.queryByRole("list", { name: "Webhooks" })).toBeNull();
    });
  });

  it("can be tested", async () => {
    const api = installFakeApi({ webhooks: { "": [fakeWebhook("News")] } });
    renderApp("/settings/integrations");
    await pick("News", "Send a test");
    expect(await screen.findByText("The test arrived")).toBeDefined();
    api.webhookTest = { state: "failed", status: 404, error: null };
    await pick("News", "Send a test");
    expect(
      await screen.findByText("The test didn't arrive: It answered with error 404"),
    ).toBeDefined();
  });

  it("have a log to send something again from", async () => {
    const failed = fakeDelivery({ state: "failed", status: null, error: "Could not connect" });
    const nextAt = new Date(Date.now() + 60_000).toISOString();
    const waiting = fakeDelivery({ event: "comment.added", state: "waiting", status: 500, nextAt });
    installFakeApi({
      webhooks: { "": [fakeWebhook("News")] },
      deliveries: [failed, waiting, fakeDelivery({ event: "test" })],
    });
    renderApp("/settings/integrations");
    await pick("News", "Show the log");
    const log = await screen.findByRole("list", { name: "Deliveries" });
    expect(within(log).getByText("Just now · Could not connect")).toBeDefined();
    expect(within(log).getByText(/It answered with error 500 · tries again at/)).toBeDefined();
    expect(within(log).getByText("Just now · answered 200")).toBeDefined();
    for (const button of within(log).getAllByRole("button", { name: "Send again" }).slice(0, 1)) {
      fireEvent.click(button);
    }
    await waitFor(() => {
      expect(within(log).getAllByText("Waiting")).toHaveLength(2);
    });
  });

  it("only let its creator edit one of the workspace, and only show it to admins", async () => {
    const webhook = fakeWebhook("News", { mayEdit: false });
    installFakeApi({ webhooks: { "": [webhook] } });
    renderApp("/settings/integrations");
    const button = await screen.findByRole("button", { name: "Actions for News" }, slow);
    fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeDefined();
    expect(screen.queryByRole("menuitem", { name: "Edit" })).toBeNull();
    cleanup();
    installFakeApi({ role: "member" });
    const router = renderApp("/settings/integrations");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/account");
    }, slow);
    expect(screen.queryByRole("link", { name: "Integrations" })).toBeNull();
  });
});
