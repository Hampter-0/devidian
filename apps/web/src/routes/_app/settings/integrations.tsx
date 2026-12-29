import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { ApiTokens } from "../../../features/api-tokens/ApiTokens.js";
import { listApiTokens } from "../../../features/api-tokens/api-tokens.api.js";
import { isAdmin } from "../../../features/auth/roles.js";
import { GithubConnection } from "../../../features/code/GithubConnection.js";
import { getGithubApp } from "../../../features/code/repositories.api.js";
import { listWebhooks } from "../../../features/webhooks/webhooks.api.js";
import { WorkspaceWebhooks } from "../../../features/webhooks/WorkspaceWebhooks.js";

export const Route = createFileRoute("/_app/settings/integrations")({
  staticData: { title: "Integrations - Settings" },
  validateSearch: z.object({ github: z.literal("failed").optional().catch(undefined) }),
  beforeLoad: ({ context }) => {
    if (context.user.role === "guest") {
      throw redirect({ to: "/settings/account", replace: true });
    }
  },
  loader: async ({ context }) => {
    if (!isAdmin(context.user)) {
      return { tokens: await listApiTokens(), admin: null };
    }
    const [tokens, webhooks, app] = await Promise.all([
      listApiTokens(),
      listWebhooks(null),
      getGithubApp(),
    ]);
    return { tokens, admin: { webhooks, app } };
  },
  component: IntegrationsTab,
});

function IntegrationsTab() {
  const { tokens, admin } = Route.useLoaderData();
  const { github } = Route.useSearch();
  return (
    <div className="space-y-10">
      <ApiTokens tokens={tokens} />
      {admin && <GithubConnection app={admin.app} failed={github === "failed"} />}
      {admin && <WorkspaceWebhooks webhooks={admin.webhooks} />}
    </div>
  );
}
