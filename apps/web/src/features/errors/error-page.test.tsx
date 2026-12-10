import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("error page", () => {
  it("explains when the API can't be reached and recovers on retry", async () => {
    installFakeApi();
    const working = globalThis.fetch;
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("Bad Gateway", { status: 502 })));
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "Can't reach the server" }, slow),
    ).toBeDefined();

    vi.stubGlobal("fetch", working);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });

  it("shows a generic message for other errors", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(Response.json({ message: "boom" }, { status: 500 })),
    );
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "Something went wrong" }, slow),
    ).toBeDefined();
  });
});
