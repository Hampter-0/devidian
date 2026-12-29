import type { ApiTokenAccess } from "@devidian/shared";

export const MCP_ROUTE = "/api/mcp";

// Tokens are for work: projects, tasks and notes. Accounts, members, backups and settings of the
// workspace need someone who signed in.
const WORK = [
  "/api/projects",
  "/api/tasks",
  "/api/comments",
  "/api/attachments",
  "/api/my-tasks",
  "/api/search",
  "/api/fields",
  "/api/views",
  "/api/polls",
  "/api/vault",
  "/api/vaults",
  "/api/company/vault",
  "/api/teams/:teamId/vault",
  "/api/shared-with-me",
];

// Who and what there is to work with.
const LOOKUPS = ["/api/workspace", "/api/members", "/api/teams", "/api/project-roles"];

// Who can see something, and where it is sent.
const CLOSED = /\/(access|shares|webhooks|repositories)(\/|$)/;

const READS = new Set(["GET", "HEAD"]);

const isUnder = (route: string, prefixes: string[]) =>
  prefixes.some((prefix) => route === prefix || route.startsWith(`${prefix}/`));

// Whether a token opens a route, by the pattern it was registered with.
export function tokenOpens(route: string, method: string, access: ApiTokenAccess) {
  // What its tools do comes by here again.
  if (route === MCP_ROUTE) {
    return true;
  }
  if (CLOSED.test(route)) {
    return false;
  }
  if (READS.has(method)) {
    return isUnder(route, [...WORK, ...LOOKUPS]);
  }
  return access === "write" && isUnder(route, WORK);
}
