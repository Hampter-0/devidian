import type { Member, Team } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Card } from "../../../components/ui/Card.js";
import { TeamActions } from "./TeamActions.js";

interface TeamsListProps {
  teams: Team[];
  members: Member[];
  canManage: boolean;
}

const SHOWN_AVATARS = 5;

function memberCount(count: number) {
  if (count === 1) {
    return "1 member";
  }
  return `${String(count)} members`;
}

function TeamAvatars({ team, members }: { team: Team; members: Member[] }) {
  const people = team.memberIds
    .map((id) => members.find((member) => member.id === id))
    .filter((member) => member !== undefined);
  return (
    <div className="flex -space-x-1.5">
      {people.slice(0, SHOWN_AVATARS).map((member) => (
        <Avatar
          key={member.id}
          name={member.name}
          src={member.image}
          size="sm"
          className="ring-2 ring-panel"
        />
      ))}
    </div>
  );
}

export function TeamsList({ teams, members, canManage }: TeamsListProps) {
  return (
    <Card className="p-0">
      <ul aria-label="Teams" className="divide-y divide-border">
        {teams.map((team) => (
          <li key={team.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{team.name}</p>
              <p className="text-sm text-text-muted">{memberCount(team.memberIds.length)}</p>
            </div>
            <TeamAvatars team={team} members={members} />
            {canManage && (
              <div className="w-9">
                <TeamActions team={team} members={members} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
