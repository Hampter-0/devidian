import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Switch } from "./Switch.js";

afterEach(cleanup);

describe("Switch", () => {
  it("toggles and reports the new state", () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Slack alerts" onCheckedChange={onCheckedChange} />);

    const toggle = screen.getByRole("switch", { name: "Slack alerts" });
    fireEvent.click(toggle);

    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
