import { APP_NAME } from "@devidian/shared";
import { CheckSquare, Shapes } from "lucide-react";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { HomeCard } from "./HomeCard.js";
import { VaultIcon } from "../../../components/ui/VaultIcon.js";

export function HomePage() {
  return (
    <>
      <PageHeader
        title="Home"
        description={`Welcome to ${APP_NAME}. Plan, document and design together.`}
      />
      <div className="grid gap-4 px-6 md:grid-cols-3 md:px-10">
        <HomeCard
          icon={<CheckSquare />}
          title="Tasks"
          text="Boards, lists and sprints for every project."
        />
        <HomeCard
          icon={<VaultIcon />}
          title="Vault"
          text="Linked markdown notes for the whole team."
        />
        <HomeCard
          icon={<Shapes />}
          title="Canvas"
          text="Diagrams and whiteboards next to your docs."
        />
      </div>
    </>
  );
}
