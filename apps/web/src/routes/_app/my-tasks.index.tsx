import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/my-tasks/")({
  beforeLoad: () => {
    throw redirect({ to: "/my-tasks/list", replace: true });
  },
});
