import type {
  CreateBranchInput,
  CreatedBranch,
  MergePullInput,
  PullDetails,
  ReviewPullInput,
} from "@devidian/shared";

// What someone does in a repository as themselves. GitHub or GitLab decides what they may.
export interface PullHost {
  details: (number: number) => Promise<PullDetails>;
  comment: (number: number, body: string) => Promise<void>;
  review: (number: number, input: ReviewPullInput) => Promise<void>;
  reply: (number: number, threadId: string, body: string) => Promise<void>;
  resolve: (number: number, threadId: string, resolved: boolean) => Promise<void>;
  merge: (number: number, input: MergePullInput) => Promise<void>;
  createBranch: (input: CreateBranchInput) => Promise<CreatedBranch>;
}

// The saved token doesn't work anymore, so the person has to connect their account again.
export class SignInAgainError extends Error {}

export const FILES_SHOWN = 300;
export const NEWER_COMMITS = "There are newer commits. Look at them first.";

export const encodedPath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

// Notes for whoever writes it, which GitHub and GitLab don't show either.
export const withoutHtmlComments = (text: string) => text.replace(/<!--[\s\S]*?-->/g, "").trim();
