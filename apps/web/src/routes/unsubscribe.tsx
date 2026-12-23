import { notificationKindSchema } from "@devidian/shared";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { UnsubscribePage } from "../features/notifications/components/UnsubscribePage.js";

// Works without signing in: the token in the link says whose emails these are.
export const Route = createFileRoute("/unsubscribe")({
  staticData: { title: "Unsubscribe" },
  validateSearch: z.object({
    token: z.string().catch(""),
    kind: notificationKindSchema.optional().catch(undefined),
  }),
  component: UnsubscribeRoute,
});

function UnsubscribeRoute() {
  const { token, kind } = Route.useSearch();
  const { workspace } = Route.useRouteContext();
  return <UnsubscribePage workspace={workspace} token={token} kind={kind} />;
}
