import type {
  MergeMethod,
  PullCheck,
  PullComment,
  PullDetails,
  PullFile,
  PullRemark,
  PullThread,
} from "@devidian/shared";
import { z } from "zod";
import { checksOfPipeline } from "./gitlab-host.js";
import { withoutHtmlComments } from "./pull-host.js";

const person = z.object({ id: z.number(), name: z.string(), avatar_url: z.string().nullable() });
const date = z.iso.datetime({ offset: true });

export const requestSchema = z.object({
  description: z.string().nullable(),
  state: z.enum(["opened", "closed", "locked", "merged"]),
  draft: z.boolean().default(false),
  sha: z.string().nullable(),
  source_branch: z.string(),
  source_project_id: z.number().nullable(),
  target_project_id: z.number(),
  detailed_merge_status: z.string().optional(),
  author: person.nullable(),
  user: z.object({ can_merge: z.boolean() }).optional(),
  updated_at: date,
  diff_refs: z
    .object({ base_sha: z.string(), head_sha: z.string(), start_sha: z.string() })
    .nullish(),
});

export const placeSchema = z.object({
  default_branch: z.string().nullish(),
  squash_option: z.enum(["never", "always", "default_on", "default_off"]).optional(),
});

export const approvalsSchema = z.object({
  user_has_approved: z.boolean().optional(),
  user_can_approve: z.boolean().optional(),
  approved_by: z.array(z.object({ user: person, approved_at: date.nullish() })),
});

export const discussionsSchema = z.array(
  z.object({
    id: z.string(),
    notes: z.array(
      z.object({
        id: z.number(),
        body: z.string(),
        author: person,
        created_at: date,
        system: z.boolean(),
        resolvable: z.boolean(),
        resolved: z.boolean().optional(),
        position: z
          .object({
            head_sha: z.string().nullish(),
            new_path: z.string().nullish(),
            old_path: z.string().nullish(),
            new_line: z.number().nullish(),
            old_line: z.number().nullish(),
          })
          .nullish(),
      }),
    ),
  }),
);

export const diffsSchema = z.array(
  z.object({
    old_path: z.string(),
    new_path: z.string(),
    diff: z.string(),
    new_file: z.boolean(),
    renamed_file: z.boolean(),
    deleted_file: z.boolean(),
  }),
);

export const jobsSchema = z.array(
  z.object({ name: z.string(), status: z.string(), web_url: z.string() }),
);

export type GitlabRequest = z.infer<typeof requestSchema>;
type Discussion = z.infer<typeof discussionsSchema>[number];
type Note = Discussion["notes"][number];

const MERGE_PROBLEMS: Record<string, string> = {
  conflict: "It has conflicts that have to be solved first",
  broken_status: "It has conflicts that have to be solved first",
  need_rebase: "The branch has to be brought up to date first",
  draft_status: "It is still a draft",
  ci_must_pass: "The pipeline has to pass first",
  ci_still_running: "The pipeline is still running",
  discussions_not_resolved: "There are comments that have to be resolved first",
  not_approved: "It has to be approved first",
  requested_changes: "Someone asked for changes",
};

const toPerson = ({ name, avatar_url: image }: z.infer<typeof person>) => ({ name, image });

function toComment(note: Note): PullComment {
  return {
    id: note.id.toString(),
    body: withoutHtmlComments(note.body),
    createdAt: new Date(note.created_at).toISOString(),
    author: toPerson(note.author),
  };
}

export function remarksFrom(
  discussions: Discussion[],
  { approved_by: approvals }: z.infer<typeof approvalsSchema>,
  changedAt: string,
): PullRemark[] {
  const said = discussions
    .flatMap(({ notes }) => notes)
    .filter(({ system, position }) => !system && !position)
    .map((note) => ({ ...toComment(note), verdict: null }));
  const approved = approvals.map(({ user, approved_at: at }) => ({
    id: `approval-${user.id.toString()}`,
    body: "",
    createdAt: new Date(at ?? changedAt).toISOString(),
    author: toPerson(user),
    verdict: "approved" as const,
  }));
  return [...said, ...approved].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function toThread({ id, notes }: Discussion, headSha: string): PullThread[] {
  const [first] = notes;
  if (!first?.position) {
    return [];
  }
  const { position } = first;
  let side: PullThread["side"] = "new";
  let line = position.new_line ?? null;
  if (line === null) {
    side = "old";
    line = position.old_line ?? null;
  }
  if (position.head_sha !== headSha) {
    line = null;
  }
  return [
    {
      id,
      path: position.new_path ?? position.old_path ?? "",
      side,
      line,
      resolved: first.resolved === true,
      canResolve: first.resolvable,
      comments: notes.filter(({ system }) => !system).map(toComment),
    },
  ];
}

export const threadsFrom = (discussions: Discussion[], headSha: string) =>
  discussions.flatMap((discussion) => toThread(discussion, headSha));

function changeOf(file: z.infer<typeof diffsSchema>[number]): PullFile["change"] {
  if (file.new_file) {
    return "added";
  }
  if (file.deleted_file) {
    return "removed";
  }
  if (file.renamed_file) {
    return "renamed";
  }
  return "changed";
}

export function toFile(file: z.infer<typeof diffsSchema>[number]): PullFile {
  let oldPath: string | null = null;
  if (file.renamed_file) {
    oldPath = file.old_path;
  }
  return {
    path: file.new_path,
    oldPath,
    change: changeOf(file),
    additions: file.diff.match(/^\+/gm)?.length ?? 0,
    deletions: file.diff.match(/^-/gm)?.length ?? 0,
    patch: file.diff || null,
  };
}

export const toChecks = (jobs: z.infer<typeof jobsSchema>): PullCheck[] =>
  jobs.map(({ name, status, web_url: url }) => ({ name, state: checksOfPipeline(status), url }));

function methodsOf({ squash_option: option }: z.infer<typeof placeSchema>): MergeMethod[] {
  if (option === "always") {
    return ["squash"];
  }
  if (option === "never") {
    return ["merge"];
  }
  if (option === "default_on") {
    return ["squash", "merge"];
  }
  return ["merge", "squash"];
}

function mergeProblem({ state, draft, user, detailed_merge_status: status }: GitlabRequest) {
  if (state !== "opened") {
    return "It is closed";
  }
  if (user?.can_merge === false) {
    return "Your account on GitLab may not merge here";
  }
  if (draft) {
    return "It is still a draft";
  }
  return MERGE_PROBLEMS[status ?? ""] ?? null;
}

export function mergeFrom(
  request: GitlabRequest,
  place: z.infer<typeof placeSchema>,
): PullDetails["merge"] {
  const problem = mergeProblem(request);
  const isHere = request.source_project_id === request.target_project_id;
  return {
    allowed: problem === null,
    problem,
    methods: methodsOf(place),
    canDeleteBranch: isHere && request.source_branch !== place.default_branch,
  };
}
