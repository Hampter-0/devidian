import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/inbox/")({
  beforeLoad: () => {
    throw redirect({ to: "/inbox/$view", params: { view: "activity" }, replace: true });
  },
});
