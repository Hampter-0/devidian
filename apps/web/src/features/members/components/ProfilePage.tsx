import type { Member, Team } from "@devidian/shared";
import { MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { ROLE_LABELS } from "../role-labels.js";

interface ProfilePageProps {
  member: Member;
  teams: Team[];
  // Left out on your own profile.
  onMessage?: () => void;
  // What they are working on.
  children: ReactNode;
}

function joined(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function ProfilePage({ member, teams, onMessage, children }: ProfilePageProps) {
  return (
    <div className="flex max-w-5xl flex-col gap-8 px-6 py-8 md:px-10">
      <header className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="flex">
          <Avatar name={member.name} src={member.image} className="size-20 text-2xl" />
        </span>
        <div className="flex min-w-48 flex-1 flex-col items-start gap-1.5">
          <h1 className="max-w-full truncate text-2xl font-semibold tracking-tight">
            {member.name}
          </h1>
          <Badge>{ROLE_LABELS[member.role]}</Badge>
        </div>
        {onMessage && (
          <Button onClick={onMessage}>
            <MessageCircle /> Message
          </Button>
        )}
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <section aria-label="Open tasks" className="min-w-0">
          <h2 className="mb-3 font-medium">Open tasks</h2>
          {children}
        </section>
        <Card className="lg:row-start-1 lg:[grid-column:2]">
          <dl className="flex flex-col gap-4 text-sm [&_dt]:mb-0.5 [&_dt]:text-text-muted">
            <div>
              <dt>Email</dt>
              <dd className="truncate">
                <a href={`mailto:${member.email}`} className="hover:underline">
                  {member.email}
                </a>
              </dd>
            </div>
            <div>
              <dt>Teams</dt>
              <dd>{teams.map(({ name }) => name).join(", ") || "None"}</dd>
            </div>
            <div>
              <dt>Joined</dt>
              <dd>{joined(member.createdAt)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
