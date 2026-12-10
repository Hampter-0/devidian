import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const requests: { url: string; method: string; body: unknown }[] = [];
let setupRequired = true;

function respond(url: string, method: string) {
  if (url === "/api/setup" && method === "GET") {
    return Response.json({ required: setupRequired });
  }
  if (url === "/api/setup/verify") {
    return new Response(null, { status: 204 });
  }
  if (url === "/api/setup") {
    setupRequired = false;
    return new Response(null, { status: 201 });
  }
  return Response.json({});
}

function fakeFetch(url: string, init: RequestInit = {}) {
  const method = init.method ?? "GET";
  let body: unknown;
  if (typeof init.body === "string") {
    body = JSON.parse(init.body);
  }
  requests.push({ url, method, body });
  return Promise.resolve(respond(url, method));
}

// Fresh module imports make the first render slow, so waits get more time than the default.
const slow = { timeout: 3000 };

// The router caches the setup status, so each test loads a fresh copy.
async function renderAt(path: string) {
  vi.resetModules();
  const { createAppRouter } = await import("../../router.js");
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(<RouterProvider router={router} />);
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

beforeEach(() => {
  requests.length = 0;
  setupRequired = true;
  vi.stubGlobal("fetch", fakeFetch);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("setup wizard", () => {
  it("sends a fresh install to the setup page", async () => {
    await renderAt("/");

    expect(await screen.findByRole("heading", { name: "Set up Devidian" }, slow)).toBeDefined();
  });

  it("is not reachable once setup is complete", async () => {
    setupRequired = false;
    await renderAt("/setup");

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });

  it("shows field errors before sending anything", async () => {
    await renderAt("/setup");
    await screen.findByLabelText("Setup code", {}, slow);
    fill("Setup code", "ABCD-EFGH-JKMN");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    fireEvent.click(await screen.findByRole("button", { name: "Create workspace" }));

    expect(screen.getByText("Enter a workspace name")).toBeDefined();
    expect(
      requests.some((request) => request.method === "POST" && request.url === "/api/setup"),
    ).toBe(false);
  });

  it("creates the workspace, signs in and opens the app", async () => {
    await renderAt("/setup");
    await screen.findByLabelText("Setup code", {}, slow);
    fill("Setup code", "ABCD-EFGH-JKMN");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await screen.findByRole("heading", { name: "Create your workspace" });
    fill("Workspace name", "Acme");
    fill("Your name", "Jane Doe");
    fill("Email", "jane@example.com");
    fill("Password", "correct-horse-battery");
    fireEvent.click(screen.getByRole("button", { name: "Create workspace" }));

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
    expect(
      requests.find((request) => request.url === "/api/setup" && request.method === "POST")?.body,
    ).toEqual({
      code: "ABCD-EFGH-JKMN",
      workspaceName: "Acme",
      name: "Jane Doe",
      email: "jane@example.com",
      password: "correct-horse-battery",
    });
    expect(requests.some((request) => request.url === "/api/auth/sign-in/email")).toBe(true);
  });
});
