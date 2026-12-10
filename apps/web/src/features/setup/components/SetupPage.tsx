import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { SetupAccountStep } from "./SetupAccountStep.js";
import { SetupCodeStep } from "./SetupCodeStep.js";

export function SetupPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState<string>();

  if (code === undefined) {
    return (
      <CenteredPage
        title="Set up Devidian"
        description="Step 1 of 2: enter the setup code to prove you run this server."
      >
        <SetupCodeStep onVerified={setCode} />
      </CenteredPage>
    );
  }

  return (
    <CenteredPage
      title="Create your workspace"
      description="Step 2 of 2: name your workspace and create the owner account."
    >
      <SetupAccountStep code={code} onComplete={() => void navigate({ to: "/" })} />
    </CenteredPage>
  );
}
