import type { PullReview, PullState, RepoChecks, RepoCommit } from "@devidian/shared";

// What a place that keeps repositories has to tell, whichever one it is.
export interface HostBranch {
  name: string;
  url: string;
  checks: RepoChecks | null;
  title: string;
  author: string;
  committedAt: Date;
}

export interface HostPull {
  number: number;
  title: string;
  url: string;
  state: PullState;
  branch: string;
  target: string;
  // From a copy of the repository, which anyone can make when it is public.
  fromOutside: boolean;
  author: { name: string; image: string | null } | null;
  // The account that opened or merged it, to find the person here.
  accountIds: { opened: string | null; merged: string | null };
  checks: RepoChecks | null;
  review: PullReview | null;
  createdAt: Date;
  mergedAt: Date | null;
  updatedAt: Date;
}

export interface HostRepository {
  externalId: string;
  path: string;
  url: string;
  defaultBranch: string | null;
}

export interface HostSnapshot extends HostRepository {
  branches: HostBranch[];
  // Those that changed last.
  pulls: HostPull[];
}

export interface RepoHost {
  snapshot: () => Promise<HostSnapshot>;
  commits: (branch: string) => Promise<RepoCommit[]>;
}

// Something the person who connected it can do something about.
export class RepoHostError extends Error {}

export function dateOrNull(value: string | null) {
  if (value === null) {
    return null;
  }
  return new Date(value);
}
