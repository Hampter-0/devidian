import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/projects/$key/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/projects/$key/board",
      params: { key: params.key },
      replace: true,
    });
  },
});
