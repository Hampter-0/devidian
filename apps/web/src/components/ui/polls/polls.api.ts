import {
  pollSchema,
  pollsSchema,
  type CreateDecisionInput,
  type CreatePollInput,
  type PollArgumentInput,
  type PollOutcomeInput,
  type UpdatePollInput,
} from "@devidian/shared";
import { apiFetch } from "../../../lib/api.js";

const pollPath = (id: string) => `/api/polls/${id}`;
const decisionsPath = (key: string) => `/api/projects/${key}/decisions`;

// Every change gives the poll as it is then.
async function ask(path: string, method?: string, body?: unknown) {
  return pollSchema.parse(await (await apiFetch(path, method, body)).json());
}

export async function listDecisions(key: string) {
  return pollsSchema.parse(await (await apiFetch(decisionsPath(key))).json());
}

export const getPoll = (id: string) => ask(pollPath(id));

export const createDecision = (key: string, input: CreateDecisionInput) =>
  ask(decisionsPath(key), "POST", input);

export const createNotePoll = (noteId: string, poll: CreatePollInput) =>
  ask("/api/polls", "POST", { noteId, poll });

export const updatePoll = (id: string, input: UpdatePollInput) => ask(pollPath(id), "PATCH", input);

export async function deletePoll(id: string) {
  await apiFetch(pollPath(id), "DELETE");
}

export const votePoll = (id: string, optionIds: string[]) =>
  ask(`${pollPath(id)}/votes`, "PUT", { optionIds });

export const addOption = (id: string, text: string) =>
  ask(`${pollPath(id)}/options`, "POST", { text });

export const renameOption = (id: string, optionId: string, text: string) =>
  ask(`${pollPath(id)}/options/${optionId}`, "PATCH", { text });

export const removeOption = (id: string, optionId: string) =>
  ask(`${pollPath(id)}/options/${optionId}`, "DELETE");

export const addArgument = (id: string, optionId: string, input: PollArgumentInput) =>
  ask(`${pollPath(id)}/options/${optionId}/arguments`, "POST", input);

export const removeArgument = (id: string, argumentId: string) =>
  ask(`${pollPath(id)}/arguments/${argumentId}`, "DELETE");

export const decide = (id: string, input: PollOutcomeInput) =>
  ask(`${pollPath(id)}/outcome`, "PUT", input);

export const reopen = (id: string) => ask(`${pollPath(id)}/outcome`, "DELETE");
