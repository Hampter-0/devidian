import { createFileRoute, redirect } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { UpdatesSettings } from "../../../features/workspace/components/UpdatesSettings.js";
import { getUpdates } from "../../../features/workspace/updates.api.js";

export const Route = createFileRoute("/_app/settings/updates")({
  staticData: { title: "Updates - Settings" },
  beforeLoad: ({ context }) => {
    if (!isAdmin(context.user)) {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  loader: () => getUpdates(),
  component: UpdatesTab,
});

function UpdatesTab() {
  return <UpdatesSettings initial={Route.useLoaderData()} />;
}
