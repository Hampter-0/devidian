import { z } from "zod";
import { personSchema } from "./people.js";

export const POLL_QUESTION_MAX = 300;
export const POLL_OPTION_MAX = 200;
export const POLL_OPTIONS_MAX = 20;
export const POLL_TEXT_MAX = 10_000;
export const POLL_ARGUMENT_MAX = 500;

const question = z.string().trim().min(1, "Ask something").max(POLL_QUESTION_MAX);
const optionText = z.string().trim().min(1, "Give the option a name").max(POLL_OPTION_MAX);

export const pollArgumentSchema = z.object({
  id: z.string(),
  // For the option, or against it.
  pro: z.boolean(),
  text: z.string(),
  // Null when the account is gone.
  author: personSchema.nullable(),
});

export const pollOptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  votes: z.number().int(),
  // Empty in an anonymous poll.
  voters: z.array(personSchema),
  arguments: z.array(pollArgumentSchema),
});

export const pollOutcomeSchema = z.object({
  optionId: z.string(),
  // Markdown.
  reason: z.string(),
  by: personSchema.nullable(),
  at: z.iso.datetime(),
});

export const pollSchema = z.object({
  id: z.string(),
  // Where it is: one of a project is a decision to make there.
  projectKey: z.string().nullable(),
  noteId: z.string().nullable(),
  question: z.string(),
  // Markdown.
  description: z.string(),
  // Whether you can pick more than one.
  multiple: z.boolean(),
  anonymous: z.boolean(),
  // Whether everyone can add options.
  open: z.boolean(),
  author: personSchema.nullable(),
  createdAt: z.iso.datetime(),
  closesAt: z.iso.datetime().nullable(),
  // Nobody can vote anymore.
  closed: z.boolean(),
  options: z.array(pollOptionSchema),
  // How many people voted.
  voterCount: z.number().int(),
  // The options you voted for.
  mine: z.array(z.string()),
  outcome: pollOutcomeSchema.nullable(),
  mayEdit: z.boolean(),
});

export const pollsSchema = z.array(pollSchema);

const newPoll = z.object({
  question,
  description: z.string().trim().max(POLL_TEXT_MAX).default(""),
  options: z
    .array(optionText)
    .max(POLL_OPTIONS_MAX)
    .refine(
      (options) => new Set(options.map((one) => one.toLowerCase())).size === options.length,
      "Name every option once",
    ),
  multiple: z.boolean().default(false),
  anonymous: z.boolean().default(false),
  open: z.boolean().default(false),
  closesAt: z.iso.datetime().nullable().default(null),
});

export const createPollSchema = newPoll.refine(
  ({ options, open }) => open || options.length >= 2,
  "Give at least two options",
);
// Options can come later, as everyone in the project can add them.
export const createDecisionSchema = newPoll.omit({ open: true });
export const createNotePollSchema = z.object({ noteId: z.uuid(), poll: createPollSchema });

export const updatePollSchema = z
  .object({
    question,
    description: z.string().trim().max(POLL_TEXT_MAX),
    // Opening it again takes away when it would close.
    closesAt: z.iso.datetime().nullable(),
    closed: z.boolean(),
  })
  .partial();

export const votePollSchema = z.object({
  optionIds: z.array(z.uuid()).max(POLL_OPTIONS_MAX),
});
export const pollOptionInputSchema = z.object({ text: optionText });
export const pollArgumentInputSchema = z.object({
  pro: z.boolean(),
  text: z.string().trim().min(1).max(POLL_ARGUMENT_MAX),
});
export const pollOutcomeInputSchema = z.object({
  optionId: z.uuid(),
  reason: z.string().trim().max(POLL_TEXT_MAX),
});

const EMBEDDED = /^poll:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

// How a note holds a poll, in the place of the title of an embedded note.
export function pollEmbed(id: string) {
  return `poll:${id}`;
}

export function pollInEmbed(title: string) {
  return EMBEDDED.exec(title)?.[1];
}

export type Poll = z.infer<typeof pollSchema>;
export type PollOption = z.infer<typeof pollOptionSchema>;
export type PollArgument = z.infer<typeof pollArgumentSchema>;
export type PollOutcome = z.infer<typeof pollOutcomeSchema>;
export type NewPoll = z.output<typeof newPoll>;
export type CreatePollInput = z.input<typeof createPollSchema>;
export type CreateDecisionInput = z.input<typeof createDecisionSchema>;
export type UpdatePollInput = z.infer<typeof updatePollSchema>;
export type PollArgumentInput = z.infer<typeof pollArgumentInputSchema>;
export type PollOutcomeInput = z.infer<typeof pollOutcomeInputSchema>;
