import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DownloadPictureMenu } from "./DownloadPictureMenu.js";
import { Toaster } from "./Toaster.js";

afterEach(cleanup);

async function choose(name: string) {
  fireEvent.keyDown(screen.getByRole("button", { name: "Download the graph" }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

describe("downloading a picture", () => {
  it("saves it as the type you pick", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<DownloadPictureMenu label="Download the graph" onSave={save} />);
    await choose("Download as SVG");
    await vi.waitFor(() => {
      expect(save).toHaveBeenCalledWith("svg");
    });
  });

  it("says so when it fails", async () => {
    const save = vi.fn().mockRejectedValue(new Error("Too big"));
    render(
      <>
        <DownloadPictureMenu label="Download the graph" onSave={save} />
        <Toaster />
      </>,
    );
    await choose("Download as PNG");
    expect(await screen.findByText("Could not make the picture. Try again.")).toBeDefined();
  });
});
