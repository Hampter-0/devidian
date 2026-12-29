import type { Member, Team } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Mail, MessageCircle, Users } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { ROLE_LABELS } from "../role-labels.js";

interface PersonCardProps {
  member: Member;
  teams: Team[];
  // Left out on your own card.
  onMessage?: () => void;
}

// Who someone is, in short.
export function PersonCard({ member, teams, onMessage }: PersonCardProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex">
          <Avatar name={member.name} src={member.image} size="lg" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{member.name}</p>
          <p className="text-xs text-text-muted">{ROLE_LABELS[member.role]}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 text-text-muted [&_svg]:size-4 [&_svg]:shrink-0">
        <li className="flex items-center gap-2">
          <Mail aria-hidden />
          <a href={`mailto:${member.email}`} className="truncate hover:text-text hover:underline">
            {member.email}
          </a>
        </li>
        {teams.length > 0 && (
          <li className="flex items-center gap-2">
            <Users aria-hidden />
            <span className="truncate">{teams.map(({ name }) => name).join(", ")}</span>
          </li>
        )}
      </ul>
      <div className="flex gap-2">
        {onMessage && (
          <Button size="sm" onClick={onMessage}>
            <MessageCircle /> Message
          </Button>
        )}
        <Link
          to="/people/$id"
          params={{ id: member.id }}
          className="inline-flex h-8 items-center rounded-lg border border-border px-3 font-medium hover:bg-border/70"
        >
          View profile
        </Link>
      </div>
    </div>
  );
}
