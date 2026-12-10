import { createFileRoute, redirect } from "@tanstack/react-router";
import { SetupPage } from "../features/setup/components/SetupPage.js";
import { isSetupRequired } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/setup")({
  staticData: { title: "Setup" },
  beforeLoad: async () => {
    if (!(await isSetupRequired())) {
      throw redirect({ to: "/" });
    }
  },
  component: SetupPage,
});
