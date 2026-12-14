import type { Member, Team } from "@devidian/shared";
import { Ellipsis, Pencil, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { DeleteTeamDialog } from "./DeleteTeamDialog.js";
import { TeamMembersDialog } from "./TeamMembersDialog.js";
import { TeamNameDialog } from "./TeamNameDialog.js";

type OpenDialog = "rename" | "members" | "delete" | undefined;

export function TeamActions({ team, members }: { team: Team; members: Member[] }) {
  const [dialog, setDialog] = useState<OpenDialog>();

  function closeWhen(open: boolean) {
    if (!open) {
      setDialog(undefined);
    }
  }

  return (
    <>
      <DropdownMenu
        align="end"
        items={[
          {
            label: "Manage members",
            icon: <Users />,
            onSelect: () => {
              setDialog("members");
            },
          },
          {
            label: "Rename",
            icon: <Pencil />,
            onSelect: () => {
              setDialog("rename");
            },
          },
          {
            label: "Delete team",
            icon: <Trash2 />,
            danger: true,
            onSelect: () => {
              setDialog("delete");
            },
          },
        ]}
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${team.name}`}>
            <Ellipsis />
          </Button>
        }
      />
      <TeamMembersDialog
        team={team}
        members={members}
        open={dialog === "members"}
        onOpenChange={closeWhen}
      />
      <TeamNameDialog team={team} open={dialog === "rename"} onOpenChange={closeWhen} />
      <DeleteTeamDialog team={team} open={dialog === "delete"} onOpenChange={closeWhen} />
    </>
  );
}
