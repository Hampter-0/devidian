import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { isAdmin } from "../../../features/auth/roles.js";
import { DeviceSettings } from "../../../features/notifications/components/DeviceSettings.js";
import { NotificationSettingsForm } from "../../../features/notifications/components/NotificationSettingsForm.js";
import { CalendarLink } from "../../../features/planning/components/CalendarLink.js";
import { getCalendarFeed } from "../../../features/planning/planning.api.js";
import { getNotificationSettings } from "../../../features/notifications/notification-settings.api.js";
import { getPush } from "../../../features/notifications/push.api.js";
import { cn } from "../../../lib/cn.js";

const CHOICE = "rounded-md px-3 py-1.5 text-sm text-text-muted hover:text-text";
const CHOSEN = "bg-panel-raised text-text";

export const Route = createFileRoute("/_app/settings/notifications")({
  staticData: { title: "Notifications - Settings" },
  validateSearch: z.object({ for: z.literal("workspace").optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ workspace: search.for === "workspace" }),
  loader: async ({ context, deps }) => {
    if (deps.workspace && isAdmin(context.user)) {
      return { scope: "workspace" as const, page: await getNotificationSettings("workspace") };
    }
    if (context.user.role === "guest") {
      const [page, push] = await Promise.all([getNotificationSettings("own"), getPush()]);
      return { scope: "own" as const, page, push };
    }
    const [page, push, feed] = await Promise.all([
      getNotificationSettings("own"),
      getPush(),
      getCalendarFeed(),
    ]);
    return { scope: "own" as const, page, push, feed };
  },
  component: NotificationsTab,
});

function NotificationsTab() {
  const { user } = Route.useRouteContext();
  const { scope, page, push, feed } = Route.useLoaderData();
  return (
    <div className="space-y-8">
      {isAdmin(user) && (
        <div className="mx-6 space-y-2 md:mx-10">
          <nav
            aria-label="Whose settings"
            className="inline-flex gap-1 rounded-lg border border-border bg-panel p-1"
          >
            <Link
              to="/settings/notifications"
              aria-current={scope === "own"}
              className={cn(CHOICE, scope === "own" && CHOSEN)}
            >
              For me
            </Link>
            <Link
              to="/settings/notifications"
              search={{ for: "workspace" }}
              aria-current={scope === "workspace"}
              className={cn(CHOICE, scope === "workspace" && CHOSEN)}
            >
              Workspace default
            </Link>
          </nav>
          {scope === "workspace" && (
            <p className="text-sm text-text-muted">
              For everyone, except in what they changed themselves.
            </p>
          )}
        </div>
      )}
      {push && <DeviceSettings userId={user.id} initial={push} />}
      <NotificationSettingsForm key={scope} scope={scope} initial={page} />
      {feed && <CalendarLink initial={feed} />}
    </div>
  );
}
