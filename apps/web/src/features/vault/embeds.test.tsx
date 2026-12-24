import { attachmentPath } from "@devidian/shared";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const FOOD = "All of it\n\n## Hay\n\nFrom the [[Shop]]\n\n## Seeds\n\nA few";

async function openPlan(content: string, ...others: ReturnType<typeof fakeNote>[]) {
  const plan = fakeNote("Plan", content);
  const api = installFakeApi({ notes: [plan, fakeNote("Food", FOOD), ...others] });
  renderApp(`/vault?note=${plan.id}`);
  const text = await screen.findByRole("textbox", { name: "Note" }, slow);
  return { api, plan, text };
}

const embed = async (title: string) =>
  within(await screen.findByRole("region", { name: `Embed of ${title}` }, slow));

const noteName = () => screen.findByRole<HTMLInputElement>("textbox", { name: "Note name" }, slow);

async function openMenu(title: string) {
  const name = `Actions for the embed of ${title}`;
  fireEvent.pointerDown((await embed(title)).getByRole("button", { name }), {
    button: 0,
    ctrlKey: false,
  });
}

function type(box: HTMLElement, text: string) {
  const { view } = (box as HTMLElement & { editor: Editor }).editor;
  act(() => {
    for (const letter of text) {
      const { from, to } = view.state.selection;
      const taken = view.someProp("handleTextInput", (handle) =>
        handle(view, from, to, letter, () => view.state.tr.insertText(letter, from, to)),
      );
      if (!taken) {
        view.dispatch(view.state.tr.insertText(letter, from, to));
      }
    }
  });
}

describe("an embedded note", () => {
  it("shows its text and opens", async () => {
    await openPlan("Before\n\n![[Food]]");
    const food = await embed("Food");
    expect(await food.findByText("All of it", undefined, slow)).toBeDefined();
    expect(food.getByRole("heading", { name: "Seeds" })).toBeDefined();
    fireEvent.click(food.getByRole("button", { name: "Food" }));
    await waitFor(async () => {
      expect((await noteName()).value).toBe("Food");
    }, slow);
  });

  it("shows one part, chosen from its menu", async () => {
    const { plan } = await openPlan("![[Food#Hay]]");
    const food = await embed("Food");
    expect(await food.findByText(/From the/, undefined, slow)).toBeDefined();
    expect(food.queryByText("A few")).toBeNull();
    await openMenu("Food");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Seeds" }));
    expect(await screen.findByText("A few", undefined, slow)).toBeDefined();
    await waitFor(() => {
      expect(plan.content).toBe("![[Food#Seeds]]");
    }, slow);
  });

  it("can be taken out", async () => {
    const { plan } = await openPlan("Before ![[Food]]");
    await openMenu("Food");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remove from this note" }));
    await waitFor(() => {
      expect(plan.content.trim()).toBe("Before");
    }, slow);
    expect(screen.queryByRole("region", { name: "Embed of Food" })).toBeNull();
  });

  it("is typed, or chosen from the list", async () => {
    const { plan, text } = await openPlan("");
    act(() => {
      text.focus();
    });
    type(text, "![[Food]]");
    expect(await (await embed("Food")).findByText("All of it", undefined, slow)).toBeDefined();
    await waitFor(() => {
      expect(plan.content).toBe("![[Food]]");
    }, slow);
    write(text, "![[Fo");
    const list = await screen.findByRole("listbox", { name: "Notes to embed" });
    fireEvent.mouseDown(within(list).getByRole("option", { name: "Food" }));
    await waitFor(() => {
      expect(plan.content).toBe("![[Food]]![[Food]]");
    }, slow);
  });

  it("can be pasted", async () => {
    const { plan, text } = await openPlan("");
    fireEvent.paste(text, {
      clipboardData: {
        files: [],
        types: ["text/plain"],
        getData: (kind: string) => ({ "text/plain": "See ![[Food]] now" })[kind] ?? "",
      },
    });
    expect(await (await embed("Food")).findByText("All of it", undefined, slow)).toBeDefined();
    await waitFor(() => {
      expect(plan.content).toBe("See ![[Food]] now");
    }, slow);
  });

  it("opens the files in it", async () => {
    const id = "00000000-0000-4000-8000-000000000001";
    const files = `![cage.png](${attachmentPath(id)}) ![plan.pdf](${attachmentPath(id)})`;
    await openPlan("![[Cage]]", fakeNote("Cage", files));
    const cage = await embed("Cage");
    expect(await cage.findByRole("img", { name: "cage.png" }, slow)).toBeDefined();
    fireEvent.click(cage.getByText("plan.pdf"));
    expect(await screen.findAllByRole("dialog")).toHaveLength(1);
  });

  it("doesn't go round in circles", async () => {
    await openPlan("![[Wheel]]", fakeNote("Wheel", "Round and ![[Plan]]"));
    const plan = await embed("Plan");
    expect(plan.getByText("This note is already open around this place.")).toBeDefined();
    expect(screen.getAllByRole("region", { name: /^Embed of/ })).toHaveLength(2);
  });

  it("tells what isn't there", async () => {
    const { api } = await openPlan("![[Food#Cage]]\n\n![[Wheel]]");
    const food = await embed("Food");
    const missing = "There is no part called Cage in this note.";
    expect(await food.findByText(missing, undefined, slow)).toBeDefined();
    const wheel = await embed("Wheel");
    expect(wheel.getByText(/isn't made yet/)).toBeDefined();
    fireEvent.click(wheel.getByRole("button", { name: "Wheel" }));
    await waitFor(() => {
      expect(api.notes.at(-1)?.title).toBe("Wheel");
    }, slow);
  });
});
