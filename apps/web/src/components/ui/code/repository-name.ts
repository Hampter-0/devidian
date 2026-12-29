import type { Repository } from "@devidian/shared";

// What to call each row's repository: nothing when there is only one.
export function repositoryNames(repositories: Repository[]) {
  if (repositories.length < 2) {
    return new Map<string, string>();
  }
  return new Map(repositories.map(({ id, path }) => [id, path]));
}
