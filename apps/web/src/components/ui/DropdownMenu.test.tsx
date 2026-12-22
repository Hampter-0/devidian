import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DropdownMenu } from "./DropdownMenu.js";

afterEach(cleanup);

function Renamer() {
  const [renaming, setRenaming] = useState(false);
  const rename = () => {
    setRenaming(true);
  };
  return (
    <>
      <DropdownMenu
        trigger={<button type="button">More</button>}
        items={[{ label: "Rename", onSelect: rename }]}
      />
      {renaming && <input autoFocus aria-label="Name" />}
    </>
  );
}

describe("DropdownMenu", () => {
  it.each(["mouse", "keyboard"])("leaves the focus in a field a pick opens, by %s", async (by) => {
    render(<Renamer />);
    fireEvent.pointerDown(screen.getByRole("button", { name: "More" }), {
      button: 0,
      ctrlKey: false,
    });
    const item = await screen.findByRole("menuitem", { name: "Rename" });
    if (by === "mouse") {
      fireEvent.pointerDown(item);
      fireEvent.click(item);
    }
    if (by === "keyboard") {
      fireEvent.keyDown(item, { key: "Enter" });
    }
    const field = await screen.findByRole("textbox", { name: "Name" });
    await waitFor(() => {
      expect(screen.queryByRole("menu")).toBeNull();
    });
    expect(document.activeElement).toBe(field);
  });
});
