import type { Member, SessionUser } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Badge } from "../../../components/ui/Badge.js";
import { PersonName } from "../../../components/ui/PersonName.js";
import { Card } from "../../../components/ui/Card.js";
import { ROLE_LABELS } from "../role-labels.js";
import { MemberActions } from "./MemberActions.js";

interface MembersListProps {
  actor: SessionUser;
  members: Member[];
}

function RoleBadge({ member }: { member: Member }) {
  if (member.role === "owner" || member.role === "admin") {
    return <Badge tone="accent">{ROLE_LABELS[member.role]}</Badge>;
  }
  return <Badge>{ROLE_LABELS[member.role]}</Badge>;
}

export function MembersList({ actor, members }: MembersListProps) {
  const [error, setError] = useState<string>();

  return (
    <Card className="divide-y divide-border p-0">
      {error && (
        <div className="p-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <ul aria-label="Members" className="divide-y divide-border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={member.name} src={member.image} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                <PersonName person={member} />
                {member.id === actor.id && <span className="text-text-muted"> (you)</span>}
              </p>
              <p className="truncate text-sm text-text-muted">{member.email}</p>
            </div>
            <RoleBadge member={member} />
            <div className="w-9">
              <MemberActions actor={actor} member={member} onError={setError} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
