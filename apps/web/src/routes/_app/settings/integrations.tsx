import { createFileRoute, redirect } from "@tanstack/react-router";
import { isAdmin } from "../../../features/auth/roles.js";
import { listWebhooks } from "../../../features/webhooks/webhooks.api.js";
import { WorkspaceWebhooks } from "../../../features/webhooks/WorkspaceWebhooks.js";

export const Route = createFileRoute("/_app/settings/integrations")({
  staticData: { title: "Integrations - Settings" },
  beforeLoad: ({ context }) => {
    if (!isAdmin(context.user)) {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  loader: () => listWebhooks(null),
  component: IntegrationsTab,
});

function IntegrationsTab() {
  return <WorkspaceWebhooks webhooks={Route.useLoaderData()} />;
}
