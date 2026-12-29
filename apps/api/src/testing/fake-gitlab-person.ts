import type { SafeRequest } from "../network/safe-request.js";

export const JOHNS_TOKEN = "glpat-john";
const AT = "2026-12-02T10:00:00.000+01:00";
const JOHN = { id: 77, name: "John Doe", avatar_url: null };

const note = {
  id: 1,
  body: "Nice",
  author: JOHN,
  created_at: AT,
  system: false,
  resolvable: false,
};

const ANSWERS: Record<string, unknown> = {
  "/user": { id: 77, username: "john" },
  "": { default_branch: "main", squash_option: "default_on" },
  "/merge_requests/4": {
    description: "Feeds it twice a day",
    state: "opened",
    draft: false,
    sha: "a1b2c3",
    source_branch: "dev-1-feed",
    source_project_id: 7,
    target_project_id: 7,
    detailed_merge_status: "mergeable",
    author: { ...JOHN, id: 1 },
    user: { can_merge: true },
    updated_at: AT,
    diff_refs: { base_sha: "b", head_sha: "a1b2c3", start_sha: "s" },
  },
  "/merge_requests/4/approvals": {
    user_can_approve: true,
    approved_by: [{ user: JOHN, approved_at: "2026-12-03T10:00:00Z" }],
  },
  "/merge_requests/4/discussions": [
    { id: "d1", notes: [note, { ...note, id: 2, body: "added 1 commit", system: true }] },
    {
      id: "d2",
      notes: [
        {
          ...note,
          id: 3,
          body: "Why?",
          resolvable: true,
          resolved: false,
          position: { head_sha: "older", new_path: "feed.ts", old_path: "feed.ts", new_line: 2 },
        },
      ],
    },
  ],
  "/merge_requests/4/diffs": [
    {
      old_path: "feed.ts",
      new_path: "feed.ts",
      diff: "@@ -1,2 +1,2 @@\n const bowl = 1;\n-give(seeds);\n+give(nuts);\n",
      new_file: false,
      renamed_file: false,
      deleted_file: false,
    },
  ],
  "/merge_requests/4/pipelines": [{ id: 9 }],
  "/pipelines/9/jobs": [{ name: "test", status: "failed", web_url: "https://example.com/9" }],
};

// The project as John sees it with a token of his own.
export function answerJohn({ method, url }: SafeRequest) {
  const path = new URL(url).pathname.replace(/^\/api\/v4/, "").replace(/^\/projects\/[^/]+/, "");
  if (method === "GET" && path in ANSWERS) {
    return { status: 200, text: JSON.stringify(ANSWERS[path]) };
  }
  if (method === "GET") {
    return { status: 404, text: "" };
  }
  if (path === "/repository/branches") {
    const web_url = "https://gitlab.example.com/hampter/seeds/-/tree/dev-1-water";
    return { status: 201, text: JSON.stringify({ name: "dev-1-water", web_url }) };
  }
  return { status: 200, text: "{}" };
}
