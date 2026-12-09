import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./Button.js";

afterEach(cleanup);

describe("Button", () => {
  it("defaults to type button so it never submits a form by accident", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("button");
  });

  it("calls onClick", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("lets className override the variant classes", () => {
    render(<Button className="bg-danger">Delete</Button>);

    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("bg-danger");
    expect(classes).not.toContain("bg-obsidian-500");
  });
});
