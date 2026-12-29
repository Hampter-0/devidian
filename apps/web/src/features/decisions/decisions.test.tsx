import { pollEmbed, type Poll } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMessage, fakeRoom } from "../../testing/fake-chat.js";
import { fakeNotification } from "../../testing/fake-inbox.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakePoll } from "../../testing/fake-polls.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

const jane = { id: testUser.id, name: testUser.name, image: null };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const base = () => ({
  projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
  members: [{ ...fakeMember(testUser.name, "owner"), id: testUser.id }],
});

const cage = () =>
  fakePoll("Which cage?", ["Wood", "Steel"], { projectKey: "DEV", open: true, author: jane });

function openDecisions(polls: Poll[], search = "") {
  const api = installFakeApi({ ...base(), polls });
  renderApp(`/projects/DEV/decisions${search}`);
  return api;
}

const dialog = async (name: string) => within(await screen.findByRole("dialog", { name }));
const click = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

async function choose(menu: string, item: string) {
  fireEvent.pointerDown(await screen.findByRole("button", { name: menu }, slow), {
    button: 0,
    ctrlKey: false,
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("decisions of a project", () => {
  it("start with a question, context and options", async () => {
    const api = openDecisions([]);
    fireEvent.click(await screen.findByRole("button", { name: "New decision" }, slow));
    const form = await dialog("New decision");
    fireEvent.change(form.getByLabelText("Question"), { target: { value: "Which wheel?" } });
    write(form.getByRole("textbox", { name: "Context" }), "It squeaks");
    fireEvent.change(form.getByLabelText("Option 1"), { target: { value: "Big" } });
    fireEvent.change(form.getByLabelText("Option 2"), { target: { value: "big" } });
    fireEvent.click(form.getByRole("button", { name: "Add decision" }));
    expect(await form.findByText("Two options are the same.")).toBeDefined();
    fireEvent.change(form.getByLabelText("Option 2"), { target: { value: "Small" } });
    fireEvent.click(form.getByRole("button", { name: "Add decision" }));
    expect(await screen.findByRole("article", { name: "Which wheel?" }, slow)).toBeDefined();
    expect(api.requests.find(({ method }) => method === "POST")?.body).toMatchObject({
      question: "Which wheel?",
      description: "It squeaks",
      options: ["Big", "Small"],
      closesAt: null,
    });
  });

  it("collect votes and reasons until one is chosen", async () => {
    const decision = cage();
    openDecisions([decision], `?decision=${decision.id}`);
    fireEvent.click(await screen.findByRole("radio", { name: "Steel" }, slow));
    await waitFor(() => {
      const steel = screen.getByRole("radio", { name: "Steel" });
      expect(steel.getAttribute("aria-checked")).toBe("true");
    });
    expect(screen.getByText(/1 person voted/)).toBeDefined();

    const wood = within(screen.getByRole("listitem", { name: "Wood" }));
    fireEvent.click(wood.getByRole("button", { name: "Add a reason against" }));
    fireEvent.change(wood.getByRole("textbox"), { target: { value: "It burns" } });
    fireEvent.click(wood.getByRole("button", { name: "Add" }));
    const against = within(wood.getByRole("region", { name: "Against" }));
    expect(await against.findByText("It burns")).toBeDefined();

    click("Decide");
    const form = await dialog("Make the decision");
    expect(form.getByRole<HTMLInputElement>("radio", { name: "Steel" }).checked).toBe(true);
    write(form.getByRole("textbox", { name: "Why" }), "Lasts longer");
    fireEvent.click(form.getByRole("button", { name: "Save decision" }));
    const outcome = within(await screen.findByRole("region", { name: "Outcome" }));
    expect(outcome.getByText("Steel")).toBeDefined();
    expect(outcome.getByText("Lasts longer")).toBeDefined();

    await choose("Decision actions", "Open voting again");
    const sure = await dialog("Open voting again?");
    fireEvent.click(sure.getByRole("button", { name: "Open voting" }));
    expect(await screen.findByRole("button", { name: "Decide" })).toBeDefined();
  });

  it("can be edited and deleted", async () => {
    const decision = cage();
    const api = openDecisions([decision], `?decision=${decision.id}`);
    await choose("Decision actions", "Edit decision");
    const form = await dialog("Edit decision");
    fireEvent.change(form.getByLabelText("Option 1"), { target: { value: "Glass" } });
    fireEvent.click(form.getByRole("button", { name: "Remove option 2" }));
    fireEvent.click(form.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("radio", { name: "Glass" })).toBeDefined();
    expect(screen.queryByRole("radio", { name: "Steel" })).toBeNull();
    await choose("Decision actions", "Delete decision");
    const sure = await dialog("Delete this decision?");
    fireEvent.click(sure.getByRole("button", { name: "Delete decision" }));
    expect(await screen.findByText("No decisions yet")).toBeDefined();
    expect(api.polls).toEqual([]);
  });

  it("are split in open and decided", async () => {
    const made = cage();
    made.question = "Which food?";
    made.outcome = {
      optionId: made.options[0]?.id ?? "",
      reason: "",
      by: jane,
      at: made.createdAt,
    };
    openDecisions([cage(), made]);
    expect(await screen.findByRole("link", { name: "Which cage?" }, slow)).toBeDefined();
    expect(screen.queryByRole("link", { name: "Which food?" })).toBeNull();
    click("Decided 1");
    expect(screen.getByRole("link", { name: "Which food?" })).toBeDefined();
  });

  it("open from the inbox", async () => {
    const decision = cage();
    const about = {
      id: decision.id,
      question: decision.question,
      projectKey: "DEV",
      projectName: "Devidian",
    };
    const item = fakeNotification("decision", null, { decision: about, text: "asked" });
    installFakeApi({ ...base(), polls: [decision], notifications: [item] });
    renderApp("/inbox/activity");
    expect(await screen.findByText(/John Doe asks what you think/, {}, slow)).toBeDefined();
    click("Open Which cage?");
    expect(await screen.findByRole("article", { name: "Which cage?" }, slow)).toBeDefined();
  });
});

describe("polls in a chat", () => {
  it("are sent and voted in there", async () => {
    const room = fakeRoom("Hampter cage", { people: [jane] });
    const api = installFakeApi({
      ...base(),
      chatRooms: [room],
      chatMessages: [fakeMessage(room, jane, "Hello")],
    });
    renderApp(`/chat/${room.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Add poll" }, slow));
    const form = await dialog("New poll");
    fireEvent.change(form.getByLabelText("Question"), { target: { value: "Pizza?" } });
    fireEvent.click(form.getByRole("button", { name: "Add poll" }));
    expect(await form.findByText(/at least two options/)).toBeDefined();
    fireEvent.change(form.getByLabelText("Option 1"), { target: { value: "Yes" } });
    fireEvent.change(form.getByLabelText("Option 2"), { target: { value: "No" } });
    fireEvent.click(form.getByRole("button", { name: "Add poll" }));
    const card = within(await screen.findByRole("region", { name: "Poll: Pizza?" }, slow));
    fireEvent.click(card.getByRole("radio", { name: "No" }));
    expect(await card.findByText("1 person voted")).toBeDefined();
    fireEvent.click(card.getByRole("radio", { name: "No" }));
    expect(await card.findByText("No votes yet")).toBeDefined();
    await choose("Actions for the poll Pizza?", "End voting");
    await waitFor(() => {
      expect(api.polls[0]?.closed).toBe(true);
    });
  });
});

describe("polls in a note", () => {
  it("show where they are in the text", async () => {
    const poll = fakePoll("Good plan?", ["Yes", "No"], { noteId: "note-1", open: true });
    const gone = "00000000-0000-4000-8000-00000000000a";
    const note = fakeNote("Plan", `![[${pollEmbed(poll.id)}]]\n\n![[${pollEmbed(gone)}]]`);
    installFakeApi({ ...base(), notes: [note], polls: [poll] });
    renderApp(`/vault?note=${note.id}`);
    const card = within(await screen.findByRole("region", { name: "Poll: Good plan?" }, slow));
    fireEvent.click(card.getByRole("radio", { name: "Yes" }));
    expect(await card.findByText("1 person voted")).toBeDefined();
    fireEvent.click(card.getByRole("button", { name: "Add option" }));
    fireEvent.change(card.getByRole("textbox"), { target: { value: "Maybe" } });
    fireEvent.click(card.getByRole("button", { name: "Add" }));
    expect(await card.findByRole("radio", { name: "Maybe" })).toBeDefined();
    expect(await screen.findByText(/This poll is gone/)).toBeDefined();
  });
});
