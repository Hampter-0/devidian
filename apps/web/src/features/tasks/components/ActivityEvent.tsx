import type { Person } from "@devidian/shared";
import { Avatar } from "../../../components/ui/Avatar.js";
import { cn } from "../../../lib/cn.js";
import { timeAgo } from "../../../lib/time-ago.js";

interface ActivityEventProps {
  name: string;
  text: string;
  at: string;
  // Only the first line, about who made the task, shows a face.
  person?: Pick<Person, "name" | "image">;
}

export function ActivityEvent({ name, text, at, person }: ActivityEventProps) {
  return (
    <li className={cn("flex gap-2 py-2 text-text-muted", !person && "pl-8 text-xs")}>
      {person && <Avatar name={person.name} src={person.image} size="sm" />}
      <p className={cn("min-w-0", person && "text-sm/6")}>
        <span className="font-bold">{name}</span> {text}
        <span aria-hidden> · </span>
        <time dateTime={at} className="text-xs">
          {timeAgo(at)}
        </time>
      </p>
    </li>
  );
}
