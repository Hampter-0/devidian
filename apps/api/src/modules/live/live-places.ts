interface Write {
  // The route as it was registered, such as "/api/projects/:key/labels/:id".
  route: string;
  params: { key?: string; id?: string };
}

// Asking how the table stands, and what only you see.
const QUIET = [
  "/api/projects/:key/poker/seat",
  "/api/tasks/:taskId/reminders",
  "/api/notification-settings",
  "/api/calendar-feed",
  "/api/inbox",
  "/api/auth",
];

// What the sidebar and the names of people everywhere come from.
const EVERYWHERE = [
  "/api/project-roles",
  "/api/teams",
  "/api/members",
  "/api/workspace",
  "/api/views",
  "/api/account/profile",
  "/api/account/avatar",
  "/api/join/:token",
];

// About the project itself rather than something in it.
const PROJECT_ITSELF = [
  "/api/projects",
  "/api/projects/:key",
  "/api/projects/:key/access",
  "/api/projects/:key/pin",
  "/api/projects/:key/duplicate",
];

function startsWithAny(route: string, starts: string[]) {
  return starts.some((start) => route === start || route.startsWith(`${start}/`));
}

function boardPlaces(route: string, project: string, key: string, id: string | undefined) {
  if (!id) {
    return [project];
  }
  const board = `board:${key}:${id}`;
  if (route.endsWith("/changes")) {
    return [board];
  }
  return [board, project];
}

function projectPlaces({ route, params }: Write, key: string) {
  const project = `project:${key}`;
  if (route.startsWith("/api/projects/:key/poker")) {
    return [`poker:${key}`];
  }
  if (route.startsWith("/api/projects/:key/stickies")) {
    return boardPlaces(route, project, key, params.id);
  }
  if (route.startsWith("/api/projects/:key/meetings")) {
    return [project];
  }
  if (PROJECT_ITSELF.includes(route)) {
    return [project, "workspace"];
  }
  return [project, "tasks"];
}

// Where something may look different after this was saved.
export function placesOf(write: Write): string[] {
  const { route, params } = write;
  if (startsWithAny(route, QUIET)) {
    return [];
  }
  if (route.includes("/notes/:id/") && params.id) {
    return [`note:${params.id}`];
  }
  if (startsWithAny(route, EVERYWHERE) || route === "/api/projects") {
    return ["workspace"];
  }
  if (params.key && route.startsWith("/api/projects/:key")) {
    return projectPlaces(write, params.key.toUpperCase());
  }
  if (startsWithAny(route, ["/api/tasks", "/api/my-tasks", "/api/comments", "/api/fields"])) {
    return ["tasks"];
  }
  return [];
}
