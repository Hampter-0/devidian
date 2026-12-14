import { createFileRoute } from "@tanstack/react-router";
import { JoinPage } from "../features/members/components/JoinPage.js";
import { getInvitePreview } from "../features/members/members.api.js";

export const Route = createFileRoute("/join/$token")({
  staticData: { title: "Join" },
  loader: async ({ params }) => ({ invite: await getInvitePreview(params.token) }),
  component: JoinRoute,
});

function JoinRoute() {
  const { token } = Route.useParams();
  const { workspace } = Route.useRouteContext();
  const { invite } = Route.useLoaderData();
  return <JoinPage workspace={workspace} token={token} invite={invite} />;
}
