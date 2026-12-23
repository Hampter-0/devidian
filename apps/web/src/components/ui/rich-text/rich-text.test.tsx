import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { write } from "../../../testing/rich-text.js";
import { FormatBar } from "./FormatBar.js";
import { RichText } from "./RichText.js";
import { RichTextField } from "./RichTextField.js";
import { useRichText } from "./use-rich-text.js";

afterEach(cleanup);

const nobody: never[] = [];

function Field({ initial = "" }: { initial?: string }) {
  const state = useRichText({ label: "Text", placeholder: "Write", initial, people: nobody });
  return (
    <>
      <FormatBar state={state} long />
      <RichTextField state={state} people={nobody} />
      <output>{state.text}</output>
    </>
  );
}

const box = () => screen.getByRole("textbox", { name: "Text" });
const stored = () => screen.getByRole("status").textContent;

function key(name: string) {
  fireEvent.keyDown(box(), { key: name });
}

describe("the / menu", () => {
  it("lists every command, narrows while typing and inserts with Enter", async () => {
    render(<Field />);
    write(box(), "/");
    expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([
      "Large heading",
      "Medium heading",
      "Small heading",
      "Bulleted list",
      "Numbered list",
      "Checklist",
      "Mention",
      "Emoji",
      "Insert link",
      "Table",
      "Divider",
      "Quote",
      "Code block",
    ]);
    write(box(), "head");
    await waitFor(() => {
      expect(screen.getAllByRole("option")).toHaveLength(3);
    });
    key("ArrowDown");
    key("Enter");
    write(box(), "Plan");
    expect(stored()).toBe("## Plan");
  });

  it("closes with Escape and leaves a / inside a word or address alone", async () => {
    render(<Field />);
    write(box(), "/");
    await screen.findByRole("listbox", { name: "Insert" });
    key("Escape");
    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
    write(box(), " and/or");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(stored()).toBe("/ and/or");
  });

  it("inserts a link", async () => {
    render(<Field />);
    write(box(), "/link");
    await screen.findByRole("option", { name: "Insert link" });
    key("Enter");
    const form = within(await screen.findByRole("form", { name: "Link" }));
    fireEvent.change(form.getByLabelText("Text"), { target: { value: "docs" } });
    fireEvent.change(form.getByLabelText("Address"), { target: { value: "example.com" } });
    fireEvent.click(form.getByRole("button", { name: "Save" }));
    expect(stored()).toBe("[docs](https://example.com)");
  });
});

describe("the format bar", () => {
  it("formats what comes next and undoes it", () => {
    render(<Field initial="Old" />);
    fireEvent.click(screen.getByRole("button", { name: "Quote" }));
    expect(stored()).toBe("> Old");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(stored()).toBe("Old");
  });
});

describe("shown text", () => {
  it("shows markup and never runs what is in it", () => {
    const { container } = render(
      <RichText text={"# Plan\n\n**now** [bad](javascript:alert) <img src=x onerror=alert(1)>"} />,
    );
    expect(screen.getByRole("heading", { name: "Plan", level: 1 })).toBeDefined();
    expect(container.querySelector("strong")?.textContent).toBe("now");
    expect(container.querySelector("a, img")).toBeNull();
    expect(container.textContent).toContain("<img src=x");
  });
});
