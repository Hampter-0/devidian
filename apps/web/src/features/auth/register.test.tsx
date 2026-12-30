import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};
const write = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

describe("making an account without an invite", () => {
  it("starts at the login page and ends with an email", async () => {
    const registration = { open: true, domains: ["example.com", "example.org"] };
    const api = installFakeApi({ signedIn: false, registration });
    renderApp("/login");

    fireEvent.click(await screen.findByRole("link", { name: "Create one" }, slow));
    expect(await screen.findByText(/an address at example.com or example.org/)).toBeDefined();
    write("Email", "jack");
    press("Continue");
    expect(screen.getByText("Enter a valid email address")).toBeDefined();
    write("Email", "jack@example.com");
    press("Continue");

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(api.requests.at(-1)?.body).toEqual({ email: "jack@example.com" });
  });

  it("isn't there while registration is closed", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/register");

    expect(await screen.findByRole("button", { name: "Sign in" }, slow)).toBeDefined();
    expect(router.state.location.pathname).toBe("/login");
    expect(screen.queryByRole("link", { name: "Create one" })).toBeNull();
  });
});

describe("the registration settings", () => {
  it("open it for some domains", async () => {
    const api = installFakeApi();
    renderApp("/settings/members");

    const open = await screen.findByLabelText("People can create an account themselves", {}, slow);
    const save = within(open.closest("form") ?? document.body).getByRole("button");
    fireEvent.click(open);
    write("Only with these email domains", "example");
    fireEvent.click(save);
    expect(screen.getByText("Enter domains like example.com")).toBeDefined();
    write("Only with these email domains", "@example.com, Example.org");
    fireEvent.click(save);

    await waitFor(() => {
      expect(api.registration).toEqual({ open: true, domains: ["example.com", "example.org"] });
    });
    expect(await screen.findByText("Saved.")).toBeDefined();
  });

  it("are for admins only", async () => {
    installFakeApi({ role: "member" });
    renderApp("/settings/members");

    expect(await screen.findByRole("heading", { name: "Members" }, slow)).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Registration" })).toBeNull();
  });
});
