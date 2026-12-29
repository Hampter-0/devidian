import type { Poll } from "@devidian/shared";
import { addDays, todayIsoDate, toIsoDate } from "../../../lib/iso-date.js";
import { addOption, removeOption, renameOption, updatePoll } from "./polls.api.js";

export interface DraftOption {
  key: string;
  // Missing for a new one.
  id?: string;
  text: string;
}

// A poll as it is filled in.
export interface PollDraft {
  question: string;
  description: string;
  options: DraftOption[];
  multiple: boolean;
  anonymous: boolean;
  open: boolean;
  closing: { day: string; time: string } | null;
}

export function newOption(text = ""): DraftOption {
  return { key: crypto.randomUUID(), text };
}

export function firstClosing() {
  return { day: addDays(todayIsoDate(), 1), time: "17:00" };
}

export function draftOf(poll: Poll | undefined): PollDraft {
  if (!poll) {
    return {
      question: "",
      description: "",
      options: [newOption(), newOption()],
      multiple: false,
      anonymous: false,
      open: false,
      closing: null,
    };
  }
  let closing: PollDraft["closing"] = null;
  if (poll.closesAt) {
    const at = new Date(poll.closesAt);
    closing = { day: toIsoDate(at), time: at.toTimeString().slice(0, 5) };
  }
  const { question, description, multiple, anonymous, open } = poll;
  const options = poll.options.map(({ id, text }) => ({ key: id, id, text }));
  return { question, description, options, multiple, anonymous, open, closing };
}

export function closesAt({ closing }: Pick<PollDraft, "closing">) {
  if (!closing) {
    return null;
  }
  return new Date(`${closing.day}T${closing.time}`).toISOString();
}

export function filledOptions({ options }: Pick<PollDraft, "options">) {
  return options
    .map((option) => ({ ...option, text: option.text.trim() }))
    .filter(({ text }) => text !== "");
}

// What is sent to make it.
export function inputOf(draft: PollDraft) {
  const { question, description, multiple, anonymous, open } = draft;
  const options = filledOptions(draft).map(({ text }) => text);
  return {
    question,
    description,
    options,
    multiple,
    anonymous,
    open,
    closesAt: closesAt(draft),
  };
}

// Saves what is different from the poll as it was.
export async function saveDraft(poll: Poll, draft: PollDraft) {
  const before = draftOf(poll);
  const { question, description } = draft;
  let end = {};
  if (closesAt(draft) !== closesAt(before)) {
    end = { closesAt: closesAt(draft) };
  }
  if (poll.closed) {
    return updatePoll(poll.id, { question, description, ...end });
  }
  const options = filledOptions(draft);
  for (const { id, text } of options) {
    if (!id) {
      await addOption(poll.id, text);
    } else if (text !== poll.options.find((one) => one.id === id)?.text) {
      await renameOption(poll.id, id, text);
    }
  }
  for (const { id } of poll.options.filter((one) => !options.some((kept) => kept.id === one.id))) {
    await removeOption(poll.id, id);
  }
  return updatePoll(poll.id, { question, description, ...end });
}
