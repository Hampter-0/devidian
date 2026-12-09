import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Avatar } from "./Avatar.js";

afterEach(cleanup);

describe("Avatar", () => {
  it("shows initials when there is no image", () => {
    render(<Avatar name="Jane Doe" />);

    expect(screen.getByLabelText("Jane Doe").textContent).toBe("JD");
  });
});
