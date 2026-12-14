import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/projects/$key/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/projects/$key/$tab",
      params: { key: params.key, tab: "board" },
      replace: true,
    });
  },
});
