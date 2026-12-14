import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getAuthConfig } from "../features/auth/auth-config.api.js";
import { JoinPage } from "../features/members/components/JoinPage.js";
import { getInvitePreview } from "../features/members/members.api.js";

export const Route = createFileRoute("/join/$token")({
  staticData: { title: "Join" },
  validateSearch: z.object({ error: z.string().optional() }),
  loader: async ({ params }) => {
    const [invite, authConfig] = await Promise.all([
      getInvitePreview(params.token),
      getAuthConfig(),
    ]);
    return { invite, github: authConfig.github };
  },
  component: JoinRoute,
});

function JoinRoute() {
  const { token } = Route.useParams();
  const { error } = Route.useSearch();
  const { workspace } = Route.useRouteContext();
  const { invite, github } = Route.useLoaderData();
  return (
    <JoinPage workspace={workspace} token={token} github={github} invite={invite} error={error} />
  );
}
