import {
  codeAccountsSchema,
  createdBranchSchema,
  goOnSchema,
  type CreateBranchInput,
  type Repository,
} from "@devidian/shared";
import { apiFetch } from "../../../lib/api.js";

export async function listCodeAccounts() {
  const response = await apiFetch("/api/code-accounts");
  return codeAccountsSchema.parse(await response.json());
}

export async function connectGitlabAccount(repositoryId: string, token: string) {
  await apiFetch("/api/code-accounts/gitlab", "POST", { repositoryId, token });
}

// Gives the page on GitHub to go to, which leads back to this one.
export async function startGithubAccount(next: string) {
  const response = await apiFetch("/api/code-accounts/github", "POST", { next });
  return goOnSchema.parse(await response.json()).url;
}

export async function disconnectCodeAccount(id: string) {
  await apiFetch(`/api/code-accounts/${id}`, "DELETE");
}

export async function createBranch({ projectKey, id }: Repository, input: CreateBranchInput) {
  const url = `/api/projects/${projectKey}/repositories/${id}/branches`;
  const response = await apiFetch(url, "POST", input);
  return createdBranchSchema.parse(await response.json());
}
