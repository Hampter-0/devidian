import type { Member, SessionUser, Team } from "@devidian/shared";
import { Plus, UsersRound } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { isAdmin } from "../../auth/roles.js";
import { TeamNameDialog } from "./TeamNameDialog.js";
import { TeamsList } from "./TeamsList.js";

interface TeamsSettingsProps {
  actor: SessionUser;
  teams: Team[];
  members: Member[];
}

export function TeamsSettings({ actor, teams, members }: TeamsSettingsProps) {
  const canManage = isAdmin(actor);
  const newTeam = (
    <TeamNameDialog
      trigger={
        <Button>
          <Plus />
          New team
        </Button>
      }
    />
  );

  if (teams.length === 0) {
    return (
      <EmptyState
        icon={<UsersRound />}
        title="No teams yet"
        description="Group people into teams, such as Backend or Design, to share projects with them."
        action={canManage && newTeam}
      />
    );
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-60 flex-1">
          <h2 className="font-medium">Teams</h2>
          <p className="text-sm text-text-muted">Share projects with a whole team at once.</p>
        </div>
        {canManage && newTeam}
      </div>
      <TeamsList teams={teams} members={members} canManage={canManage} />
    </section>
  );
}
