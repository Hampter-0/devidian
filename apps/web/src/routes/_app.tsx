import type { SessionUser } from "@devidian/shared";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { isAdmin } from "../features/auth/roles.js";
import { getSessionUser, needsTwoFactor } from "../features/auth/session.api.js";
import { useTwoFactorNeeded } from "../features/auth/use-two-factor-needed.js";
import { UserMenu } from "../features/auth/components/UserMenu.js";
import { useMessagePerson } from "../features/chat/use-message-person.js";
import { useRoomUpdates, useUnreadMessages } from "../features/chat/rooms.js";
import { TaskKeysContext } from "../components/ui/rich-text/task-refs.js";
import { useLive } from "../lib/live/use-live.js";
import { useUnread, useUnreadUpdates } from "../features/inbox/unread.js";
import { usePushMessages } from "../features/notifications/use-push-messages.js";
import { useReportTimezone } from "../features/notifications/use-report-timezone.js";
import { MentionsProvider } from "../features/members/components/MentionsProvider.js";
import { listMembers } from "../features/members/members.api.js";
import { NewProjectDialog } from "../features/projects/components/NewProjectDialog.js";
import { SidebarProjects } from "../features/projects/components/SidebarProjects.js";
import { listProjects } from "../features/projects/projects.api.js";
import { findMentions } from "../features/search/find-mentions.js";
import { SearchDialog } from "../features/search/components/SearchDialog.js";
import { searchPages } from "../features/search/search-pages.js";
import { useSearchActions } from "../features/search/use-search-actions.js";
import { useSearchShortcut } from "../features/search/use-search-shortcut.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";
import { AppShell } from "../features/shell/components/AppShell.js";
import { listTeams } from "../features/teams/teams.api.js";

// Guests only see what is shared with them directly, which comes with tasks later.
async function loadSidebar(user: SessionUser) {
  if (user.role === "guest") {
    return { projects: [], teams: [], members: [] };
  }
  const [projects, teams, members] = await Promise.all([
    listProjects(),
    listTeams(),
    listMembers(),
  ]);
  return { projects, teams, members };
}

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    await redirectToSetupIfNeeded();
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
    if (user.mustChangePassword) {
      throw redirect({ to: "/choose-password" });
    }
    if (await needsTwoFactor(user)) {
      throw redirect({ to: "/set-up-two-factor", search: { redirect: location.href } });
    }
    return { user };
  },
  loader: ({ context }) => loadSidebar(context.user),
  component: AppLayout,
});

function AppLayout() {
  const { user, workspace } = Route.useRouteContext();
  const { projects, teams, members } = Route.useLoaderData();
  useLive();
  useTwoFactorNeeded();
  useUnreadUpdates();
  useReportTimezone(user);
  usePushMessages(user.id);
  const isGuest = user.role === "guest";
  useRoomUpdates(!isGuest, [...projects, ...teams]);
  const messages = useUnreadMessages();
  let unreadMessages: number | undefined;
  if (!isGuest) {
    unreadMessages = messages;
  }
  const taskKeys = useMemo(() => projects.map(({ key }) => key), [projects]);
  const { count } = useUnread();
  const search = useSearchShortcut();
  const [addingProject, setAddingProject] = useState(false);
  const searchActions = useSearchActions(() => {
    setAddingProject(true);
  });
  const message = useMessagePerson();
  const viewer = useMemo(
    () => ({ userId: user.id, workspaceName: workspace.name }),
    [user.id, workspace.name],
  );
  const find = useCallback((query: string) => findMentions(query, viewer), [viewer]);
  let findForUser: typeof find | undefined;
  if (!isGuest) {
    findForUser = find;
  }
  const people = members.filter((member) => member.id !== user.id);

  return (
    <AppShell
      workspace={workspace}
      unread={count}
      unreadMessages={unreadMessages}
      onSearch={() => {
        search.setOpen(true);
      }}
      userMenu={(collapsed) => <UserMenu user={user} collapsed={collapsed} />}
      projects={(onNavigate) => (
        <SidebarProjects
          user={user}
          projects={projects}
          teams={teams}
          people={people}
          onNavigate={onNavigate}
        />
      )}
    >
      <TaskKeysContext.Provider value={taskKeys}>
        <MentionsProvider
          members={members}
          teams={teams}
          userId={user.id}
          find={findForUser}
          onMessage={(id) => void message(id)}
        >
          <Outlet />
        </MentionsProvider>
      </TaskKeysContext.Provider>
      <SearchDialog
        open={search.open}
        onOpenChange={search.setOpen}
        viewer={viewer}
        canSearch={!isGuest}
        projects={projects}
        pages={searchPages({
          workspaceName: workspace.name,
          isAdmin: isAdmin(user),
          teams: teams.filter(({ memberIds }) => memberIds.includes(user.id)),
        })}
        actions={(query) => {
          if (isGuest) {
            return [];
          }
          return searchActions(query);
        }}
      />
      <NewProjectDialog
        teams={teams}
        people={people}
        controls={{ open: addingProject, onOpenChange: setAddingProject }}
      />
    </AppShell>
  );
}
