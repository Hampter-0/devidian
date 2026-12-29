import { createFileRoute, redirect } from "@tanstack/react-router";
import { ApiTokens } from "../../../features/api-tokens/ApiTokens.js";
import { listApiTokens } from "../../../features/api-tokens/api-tokens.api.js";
import { isAdmin } from "../../../features/auth/roles.js";
import { listWebhooks } from "../../../features/webhooks/webhooks.api.js";
import { WorkspaceWebhooks } from "../../../features/webhooks/WorkspaceWebhooks.js";

export const Route = createFileRoute("/_app/settings/integrations")({
  staticData: { title: "Integrations - Settings" },
  beforeLoad: ({ context }) => {
    if (context.user.role === "guest") {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  loader: async ({ context }) => {
    if (!isAdmin(context.user)) {
      return { tokens: await listApiTokens(), webhooks: null };
    }
    const [tokens, webhooks] = await Promise.all([listApiTokens(), listWebhooks(null)]);
    return { tokens, webhooks };
  },
  component: IntegrationsTab,
});

function IntegrationsTab() {
  const { tokens, webhooks } = Route.useLoaderData();
  return (
    <div className="space-y-10">
      <ApiTokens tokens={tokens} />
      {webhooks && <WorkspaceWebhooks webhooks={webhooks} />}
    </div>
  );
}
