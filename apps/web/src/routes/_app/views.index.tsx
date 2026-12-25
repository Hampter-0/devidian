import { createFileRoute, redirect } from "@tanstack/react-router";
import { ALL_TASKS } from "../../features/tasks/views/shown-view.js";

export const Route = createFileRoute("/_app/views/")({
  beforeLoad: () => {
    throw redirect({ to: "/views/$id", params: { id: ALL_TASKS }, replace: true });
  },
});
