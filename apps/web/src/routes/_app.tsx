import type { SessionUser } from "@devidian/shared";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSessionUser } from "../features/auth/session.api.js";
import { UserMenu } from "../features/auth/components/UserMenu.js";
import { useUnread, useUnreadUpdates } from "../features/inbox/unread.js";
import { useReportTimezone } from "../features/notifications/use-report-timezone.js";
import { listMembers } from "../features/members/members.api.js";
import { SidebarProjects } from "../features/projects/components/SidebarProjects.js";
import { listProjects } from "../features/projects/projects.api.js";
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
    return { user };
  },
  loader: ({ context }) => loadSidebar(context.user),
  component: AppLayout,
});

function AppLayout() {
  const { user, workspace } = Route.useRouteContext();
  const { projects, teams, members } = Route.useLoaderData();
  useUnreadUpdates();
  useReportTimezone(user);
  const { count } = useUnread();
  const people = members.filter((member) => member.id !== user.id);

  return (
    <AppShell
      workspace={workspace}
      unread={count}
      userMenu={(collapsed) => <UserMenu user={user} collapsed={collapsed} />}
      projects={(onNavigate) => (
        <SidebarProjects
          projects={projects}
          teams={teams}
          people={people}
          onNavigate={onNavigate}
        />
      )}
    >
      <Outlet />
    </AppShell>
  );
}
