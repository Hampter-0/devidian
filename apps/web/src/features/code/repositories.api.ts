import {
  githubAppStateSchema,
  githubManifestSchema,
  githubRepositoriesSchema,
  repoCommitsSchema,
  type ConnectRepositoryInput,
  type MakeGithubAppInput,
  type UpdateRepositoryInput,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

const urlOf = (projectKey: string, id: string) => `/api/projects/${projectKey}/repositories/${id}`;

export async function connectRepository(projectKey: string, input: ConnectRepositoryInput) {
  await apiFetch(`/api/projects/${projectKey}/repositories`, "POST", input);
}

export async function updateRepository(
  projectKey: string,
  id: string,
  changes: UpdateRepositoryInput,
) {
  await apiFetch(urlOf(projectKey, id), "PATCH", changes);
}

export async function disconnectRepository(projectKey: string, id: string) {
  await apiFetch(urlOf(projectKey, id), "DELETE");
}

export async function refreshRepository(projectKey: string, id: string) {
  await apiFetch(`${urlOf(projectKey, id)}/refresh`, "POST");
}

export async function listCommits(projectKey: string, id: string, branch: string) {
  const query = new URLSearchParams({ branch }).toString();
  const response = await apiFetch(`${urlOf(projectKey, id)}/commits?${query}`);
  return repoCommitsSchema.parse(await response.json());
}

export async function getGithubApp() {
  const response = await apiFetch("/api/github-app");
  return githubAppStateSchema.parse(await response.json()).app;
}

export async function makeGithubManifest(input: MakeGithubAppInput) {
  const response = await apiFetch("/api/github-app/manifest", "POST", input);
  return githubManifestSchema.parse(await response.json());
}

export async function removeGithubApp() {
  await apiFetch("/api/github-app", "DELETE");
}

export async function listGithubRepositories() {
  const response = await apiFetch("/api/github-app/repositories");
  return githubRepositoriesSchema.parse(await response.json());
}
