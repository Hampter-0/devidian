import type { Backups, SessionUser, Updates, Workspace } from "@devidian/shared";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { clearServerConfigCache } from "../lib/server-config.api.js";
import { clearSessionCache } from "../features/auth/session.api.js";
import { clearRooms } from "../features/chat/rooms.js";
import { clearUnread } from "../features/inbox/unread.js";
import { clearSetupStatusCache } from "../features/setup/setup.api.js";
import { clearWorkspaceCache } from "../features/workspace/workspace.api.js";
import { createAppRouter } from "../router.js";

export { testPassword } from "./fake-account.js";
import { accountResponse, testPassword, type FakeAccountState } from "./fake-account.js";
import { fakePushState, pushResponse, type FakePushState } from "./fake-push.js";
import { fakeSessionsState } from "./fake-sessions.js";
import { fakeTwoFactorState, twoFactorChallenge } from "./fake-two-factor.js";
import { fakeMembersState, membersResponse, type FakeMembersState } from "./fake-members.js";
import { fieldsResponse } from "./fake-fields.js";
import { myTasksResponse } from "./fake-my-tasks.js";
import { templatesResponse, type FakeTemplatesState } from "./fake-templates.js";
import { DEFAULT_STICKY_COLORS } from "@devidian/shared";
import { calendarFeedResponse } from "./fake-planning.js";
import { fakeSeat } from "./fake-poker.js";
import { projectsResponse, type FakeProjectsState } from "./fake-projects.js";
import type { FakeStoriesState } from "./fake-comments.js";
import { taskExtrasResponse } from "./fake-task-extras.js";
import { chatResponse, type FakeChatState } from "./fake-chat.js";
import { pollsResponse, type FakePollsState } from "./fake-polls.js";
import { inboxResponse, type FakeInboxState } from "./fake-inbox.js";
import {
  fakeNotificationSettingsState,
  notificationSettingsResponse,
  type FakeNotificationSettingsState,
} from "./fake-notification-settings.js";
import { fakeFile, installFakeUploads } from "./fake-files.js";
import { vaultResponse, type FakeVaultState } from "./fake-vault.js";
import { searchResponse } from "./fake-search.js";
import { rolesResponse, type FakeRolesState } from "./fake-roles.js";
import { viewsResponse, type FakeViewsState } from "./fake-views.js";
import { apiTokensResponse, type FakeApiTokensState } from "./fake-api-tokens.js";
import { codeResponse, fakeCodeState, type FakeCodeState } from "./fake-code.js";
import { fakePasskeysState, passkeysResponse, type FakePasskeysState } from "./fake-passkeys.js";
import { fakeWebhooksState, webhooksResponse, type FakeWebhooksState } from "./fake-webhooks.js";
import { teamsResponse, type FakeTeamsState } from "./fake-teams.js";

export const testUser: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Jane Doe",
  email: "jane@example.com",
  image: null,
  role: "owner",
  mustChangePassword: false,
  twoFactorEnabled: false,
};

interface FakeApiState
  extends
    FakeAccountState,
    FakeMembersState,
    FakeTeamsState,
    FakeProjectsState,
    FakeTemplatesState,
    FakeViewsState,
    FakeRolesState,
    FakeStoriesState,
    FakeInboxState,
    FakeChatState,
    FakePollsState,
    FakeVaultState,
    FakeNotificationSettingsState,
    FakePushState,
    FakeApiTokensState,
    FakeCodeState,
    FakePasskeysState,
    FakeWebhooksState {
  setupRequired: boolean;
  signedIn: boolean;
  role: SessionUser["role"];
  github: boolean;
  uploads: "working" | "waiting" | "failing";
  workspace: Workspace;
  backups: Backups;
  updates: Updates;
  requests: { url: string; method: string; body: unknown }[];
}

function parseBody(init: RequestInit) {
  if (init.body instanceof Blob) {
    return init.body;
  }
  if (typeof init.body !== "string") {
    return undefined;
  }
  return JSON.parse(init.body) as unknown;
}

function signIn(state: FakeApiState, body: unknown) {
  const { password } = body as { password?: string };
  if (password !== testPassword) {
    return Response.json({ message: "Invalid email or password" }, { status: 401 });
  }
  if (state.twoFactorEnabled) {
    return twoFactorChallenge(state);
  }
  state.signedIn = true;
  return Response.json({});
}

function workspaceResponse(state: FakeApiState, url: string, method: string, body: unknown) {
  let image: "logoUrl" | "iconUrl" = "logoUrl";
  if (url.endsWith("/icon")) {
    image = "iconUrl";
  }
  if (method === "PATCH") {
    state.workspace = { ...state.workspace, ...(body as Partial<Workspace>) };
  }
  if (method === "PUT") {
    state.workspace[image] = `${url}/new-logo.png`;
  }
  if (method === "DELETE") {
    state.workspace[image] = null;
  }
  return Response.json(state.workspace);
}

export const validResetToken = "valid-reset-token";

function resetPassword(body: unknown) {
  const { token } = body as { token?: string };
  if (token !== validResetToken) {
    return Response.json({ message: "Invalid token", code: "INVALID_TOKEN" }, { status: 400 });
  }
  return Response.json({ status: true });
}

function sessionResponse(state: FakeApiState) {
  if (!state.signedIn) {
    return Response.json(null);
  }
  return Response.json({
    session: { userId: testUser.id },
    user: {
      ...testUser,
      ...state.profile,
      role: state.role,
      mustChangePassword: state.mustChangePassword,
      twoFactorEnabled: state.twoFactorEnabled,
    },
  });
}

const me = { id: testUser.id, name: testUser.name, image: null };

function respond(state: FakeApiState, url: string, method: string, body: unknown) {
  const route = `${method} ${url}`;
  const members =
    accountResponse(state, route, body) ??
    searchResponse(state, url) ??
    notificationSettingsResponse(state, url, method, body) ??
    pushResponse(state, url, method, body) ??
    apiTokensResponse(state, url, method, body) ??
    codeResponse(state, url, method, body) ??
    passkeysResponse(state, url, method, body) ??
    webhooksResponse(state, me, url, method, body) ??
    calendarFeedResponse(state, url, method, body) ??
    membersResponse(state, url, method, body) ??
    vaultResponse(state, url, method, body) ??
    teamsResponse(state, url, method, body) ??
    myTasksResponse(state, testUser.id, url, method, body) ??
    inboxResponse(state, url, method, body) ??
    pollsResponse(state, me, url, method, body) ??
    chatResponse(state, me, url, method, body) ??
    taskExtrasResponse(state, me, url, method, body) ??
    fieldsResponse(state, url, method, body) ??
    viewsResponse(state, url, method, body) ??
    rolesResponse(state, state.members, url, method, body) ??
    templatesResponse(state, me, url, method, body) ??
    projectsResponse(state, testUser.id, url, method, body);
  if (members) {
    return members;
  }
  if (route === "GET /api/setup") {
    return Response.json({ required: state.setupRequired });
  }
  if (route === "POST /api/setup/verify") {
    return new Response(null, { status: 204 });
  }
  if (route === "POST /api/setup") {
    state.setupRequired = false;
    return new Response(null, { status: 201 });
  }
  if (route === "GET /api/auth/get-session") {
    return sessionResponse(state);
  }
  if (route === "POST /api/auth/sign-in/email") {
    return signIn(state, body);
  }
  if (url === "/api/backups") {
    if (method === "POST") {
      state.backups = { ...state.backups, running: true };
    }
    return Response.json(state.backups);
  }
  if (url.startsWith("/api/updates")) {
    return Response.json(state.updates);
  }
  if (url.startsWith("/api/workspace")) {
    return workspaceResponse(state, url, method, body);
  }
  if (route === "GET /api/config") {
    return Response.json({ github: state.github, maxUploadMb: 1 });
  }
  if (route === "POST /api/auth/sign-in/social" || route === "POST /api/auth/link-social") {
    return Response.json({
      url: "https://github.com/login/oauth/authorize?state=test",
      redirect: true,
    });
  }
  if (route === "GET /api/auth/list-accounts") {
    return Response.json(state.accounts);
  }
  if (route === "POST /api/auth/unlink-account") {
    const { accountId } = body as { accountId: string };
    state.accounts = state.accounts.filter((account) => account.id !== accountId);
    return Response.json({ status: true });
  }
  if (route === "POST /api/auth/request-password-reset") {
    return Response.json({ status: true });
  }
  if (route === "POST /api/auth/reset-password") {
    return resetPassword(body);
  }
  if (route === "POST /api/auth/sign-out") {
    state.signedIn = false;
  }
  return Response.json({});
}

export function installFakeApi(initial: Partial<Omit<FakeApiState, "requests">> = {}) {
  const state: FakeApiState = {
    setupRequired: false,
    signedIn: true,
    role: "owner",
    mustChangePassword: false,
    github: false,
    uploads: "working",
    accounts: [{ id: "credential-1", providerId: "credential" }],
    workspace: { name: "Company", logoUrl: null, iconUrl: null, accent: null },
    poker: { taskId: null, deck: "points", revealed: false, seats: [fakeSeat(testUser)] },
    meetings: [],
    stickyBoards: [],
    stickyColors: DEFAULT_STICKY_COLORS,
    meetingChanges: {},
    calendarFeed: { url: null, tasks: false },
    backups: {
      state: "on",
      running: false,
      last: null,
      failedAt: null,
      count: 0,
      kept: 14,
      time: "03:00",
    },
    updates: {
      channel: "release",
      installed: "1.0.0",
      latest: null,
      isNew: false,
      changes: [],
      checkedAt: null,
      problem: null,
    },
    profile: { name: testUser.name, image: null, timezone: null },
    requests: [],
    ...fakeMembersState(),
    ...fakeTwoFactorState(),
    ...fakeSessionsState(),
    ...fakeNotificationSettingsState(),
    ...fakePushState(),
    apiTokens: [],
    ...fakeCodeState(),
    ...fakePasskeysState(),
    ...fakeWebhooksState(),
    teams: [],
    projects: [],
    templates: [],
    views: [],
    projectRoles: [],
    givenRoles: {},
    tasks: [],
    sections: [],
    sprints: [],
    labels: [],
    fields: [],
    stories: {},
    attachments: [],
    notifications: [],
    polls: [],
    chatRooms: [],
    chatMessages: [],
    folders: [],
    notes: [],
    vaultInfo: {
      id: "vault-1",
      home: { kind: "own", id: testUser.id, name: testUser.name },
      full: true,
      level: "editor",
      settings: { templatesFolderId: null, dailyFolderId: null, dailyTemplateId: null },
    },
    shares: [],
    comments: [],
    versions: [],
    sharedVaults: [],
    ...initial,
  };
  vi.stubGlobal("fetch", (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const body = parseBody(init);
    state.requests.push({ url, method, body });
    return Promise.resolve(respond(state, url, method, body));
  });
  installFakeUploads((url) => {
    state.requests.push({ url, method: "POST", body: undefined });
    if (state.uploads === "waiting") {
      return undefined;
    }
    if (state.uploads === "failing") {
      return { status: 500, body: {} };
    }
    if (url.includes("/vault/files") || url.includes("/chat/rooms")) {
      return { status: 201, body: { id: crypto.randomUUID() } };
    }
    const task = state.tasks.find(({ id }) => url.includes(id));
    if (!task) {
      return undefined;
    }
    return { status: 201, body: { id: fakeFile(state, task, me, url).id } };
  });
  return state;
}

export function renderApp(path: string) {
  clearSessionCache();
  clearSetupStatusCache();
  clearWorkspaceCache();
  clearServerConfigCache();
  clearUnread();
  clearRooms();
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(<RouterProvider router={router} />);
  return router;
}

// For what loads code first, such as a page or the panel with its text editor.
export const slow = { timeout: 10_000 };
