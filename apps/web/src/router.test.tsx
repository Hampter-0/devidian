import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createAppRouter } from "./router.js";

function renderAt(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("router", () => {
  it("renders the home page at /", async () => {
    renderAt("/");

    expect(await screen.findByRole("heading", { name: "Devidian" })).toBeDefined();
  });

  it("renders the not found page for unknown paths", async () => {
    renderAt("/does-not-exist");

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
  });
});
