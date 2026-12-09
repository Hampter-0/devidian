import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";

afterEach(cleanup);

function renderDialog() {
  render(
    <Dialog
      title="Delete project"
      description="This cannot be undone."
      trigger={<Button>Open</Button>}
    >
      <p>Body</p>
    </Dialog>,
  );
}

describe("Dialog", () => {
  it("opens from the trigger", () => {
    renderDialog();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    const dialog = screen.getByRole("dialog", { name: "Delete project" });
    expect(dialog.getAttribute("aria-describedby")).not.toBeNull();
  });

  it("closes with the close button", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
