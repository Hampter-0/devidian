import {
  pullPageSchema,
  type MergePullInput,
  type PullPage,
  type ReviewPullInput,
} from "@devidian/shared";
import { apiFetch } from "../../../lib/api.js";

export interface PullPlace {
  projectKey: string;
  repositoryId: string;
  number: number;
}

const urlOf = ({ projectKey, repositoryId, number }: PullPlace) =>
  `/api/projects/${projectKey}/repositories/${repositoryId}/pulls/${number.toString()}`;

export async function getPull(place: PullPlace): Promise<PullPage> {
  const response = await apiFetch(urlOf(place));
  return pullPageSchema.parse(await response.json());
}

export async function commentOnPull(place: PullPlace, body: string) {
  await apiFetch(`${urlOf(place)}/comments`, "POST", { body });
}

export async function replyInThread(place: PullPlace, threadId: string, body: string) {
  await apiFetch(`${urlOf(place)}/replies`, "POST", { threadId, body });
}

export async function resolveThread(place: PullPlace, threadId: string, resolved: boolean) {
  await apiFetch(`${urlOf(place)}/threads`, "POST", { threadId, resolved });
}

export async function reviewPull(place: PullPlace, input: ReviewPullInput) {
  await apiFetch(`${urlOf(place)}/reviews`, "POST", input);
}

export async function mergePull(place: PullPlace, input: MergePullInput) {
  await apiFetch(`${urlOf(place)}/merge`, "POST", input);
}
