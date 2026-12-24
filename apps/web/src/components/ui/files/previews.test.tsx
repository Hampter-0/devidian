import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { strToU8, zipSync } from "fflate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileViewer } from "./FileViewer.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(name: string, content: BodyInit, headers?: HeadersInit) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response(content, { headers }))),
  );
  const file = { id: "one", name };
  const onShow = vi.fn();
  const files = [file, { id: "two", name: "two.zip" }];
  render(<FileViewer files={files} file={file} onShow={onShow} onClose={vi.fn()} />);
  return onShow;
}

const slow = { timeout: 10_000 };

describe("the preview of a file", () => {
  it("shows a table of a CSV file", async () => {
    const onShow = show("seeds.csv", "Name;Price\nHay;12");
    expect(await screen.findByRole("cell", { name: "Hay" }, slow)).toBeDefined();
    expect(screen.getByRole("columnheader", { name: "B" })).toBeDefined();
    fireEvent.keyDown(screen.getByRole("region", { name: "seeds.csv" }), { key: "ArrowRight" });
    expect(onShow).not.toHaveBeenCalled();
  });

  it("shows long tables bit by bit", async () => {
    show("long.csv", Array.from({ length: 300 }, (_, index) => `row ${String(index)}`).join("\n"));
    expect(await screen.findByRole("cell", { name: "row 199" }, slow)).toBeDefined();
    expect(screen.queryByRole("cell", { name: "row 200" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show more rows" }));
    expect(screen.getByRole("cell", { name: "row 299" })).toBeDefined();
  });

  it("goes to another sheet", async () => {
    const sheet = (text: string) =>
      strToU8(
        `<x:worksheet xmlns:x="m"><x:sheetData><x:row><x:c t="inlineStr"><x:is><x:t>${text}</x:t></x:is></x:c></x:row></x:sheetData></x:worksheet>`,
      );
    const file = zipSync({
      "xl/workbook.xml": strToU8(
        '<workbook xmlns:r="r"><sheets><sheet name="Food" r:id="a"/><sheet name="Secret" state="hidden" r:id="a"/><sheet name="Cage" r:id="b"/></sheets></workbook>',
      ),
      "xl/_rels/workbook.xml.rels": strToU8(
        '<Relationships><Relationship Id="a" Target="/xl/worksheets/a.xml"/><Relationship Id="b" Target="worksheets/b.xml"/></Relationships>',
      ),
      "xl/worksheets/a.xml": sheet("Hay"),
      "xl/worksheets/b.xml": sheet("Wheel"),
    });
    show("costs.xlsx", new Uint8Array(file));
    expect(await screen.findByRole("cell", { name: "Hay" }, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Secret" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cage" }));
    expect(await screen.findByRole("cell", { name: "Wheel" })).toBeDefined();
  });

  it("shows Markdown as it is meant", async () => {
    show("readme.md", "---\ntitle: x\n---\n# Cage\n\n**Clean** it");
    expect(await screen.findByRole("heading", { name: "Cage" }, slow)).toBeDefined();
    expect(screen.queryByText(/title: x/)).toBeNull();
  });

  it("shows code as it is written", async () => {
    show("page.html", "<b>hampter</b>");
    expect(await screen.findByText("<b>hampter</b>", undefined, slow)).toBeDefined();
  });

  it("leaves a PDF to the browser when it can show one", () => {
    show("manual.pdf", "");
    expect(document.querySelector("iframe")?.title).toBe("manual.pdf");
  });

  it("draws the pages of a PDF on a phone", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("coarse") }));
    show("manual.pdf", "");
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.getByText("Loading…")).toBeDefined();
  });

  it("offers a file it can't show as a download", async () => {
    show("broken.xlsx", "hampter");
    expect(await screen.findByText("This file could not be opened", undefined, slow)).toBeDefined();
    cleanup();
    show("huge.csv", "a", { "content-length": "999999999" });
    expect(
      await screen.findByText("This file is too large to show", undefined, slow),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: "Download file" })).toBeDefined();
  });
});
