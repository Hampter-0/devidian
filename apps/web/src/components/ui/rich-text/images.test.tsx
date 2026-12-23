import { attachmentPath } from "@devidian/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseMarkdown, toMarkdown } from "./markdown.js";
import { RichText } from "./RichText.js";

const ID = "00000000-0000-4000-8000-000000000001";
const OWN = `![cage.png](${attachmentPath(ID)})`;

afterEach(cleanup);

describe("images in text", () => {
  it.each([OWN, `Before\n\n${OWN}\n\nAfter`, `Next to ${OWN} text`, `- one\n- ${OWN}`])(
    "keeps %s the same",
    (text) => {
      expect(toMarkdown(parseMarkdown(text))).toBe(text);
    },
  );

  it("opens an image of our own", () => {
    const onImage = vi.fn();
    render(<RichText text={OWN} onImage={onImage} />);
    fireEvent.click(screen.getByRole("button", { name: "Open cage.png" }));
    expect(onImage).toHaveBeenCalledWith(ID, "cage.png");
  });

  it("only links to an image from elsewhere", () => {
    render(<RichText text="![cat](https://example.com/cat.png)" onImage={vi.fn()} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("link", { name: "cat" })).toHaveProperty(
      "href",
      "https://example.com/cat.png",
    );
  });

  it("leaves only the name in an excerpt or behind an unsafe address", () => {
    const { container } = render(<RichText text={`${OWN}\n\n![bad](javascript:alert(1))`} />);
    expect(container.textContent).toBe("cage.pngbad");
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("other parts of a text to read", () => {
  it("shows a file as a card that opens", () => {
    const onImage = vi.fn();
    render(<RichText text={`![plan.pdf](${attachmentPath(ID)})`} onImage={onImage} />);
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "plan.pdf" }));
    expect(onImage).toHaveBeenCalledWith(ID, "plan.pdf");
  });

  it("shows a checklist that can't be ticked", () => {
    render(<RichText text={"- [x] Hay\n- [ ] Seeds"} />);
    expect(screen.getByRole("checkbox", { name: "Hay" })).toHaveProperty("checked", true);
    const open = screen.getByRole("checkbox", { name: "Seeds" });
    expect(open).toHaveProperty("checked", false);
    expect(open).toHaveProperty("disabled", true);
  });
});
