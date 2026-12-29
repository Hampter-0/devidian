import type { Person } from "@devidian/shared";
import { cn } from "../../lib/cn.js";
import { PersonLink } from "./rich-text/PersonLink.js";
import { usePersonCard } from "./rich-text/use-person-card.js";

interface PersonNameProps {
  // Null for someone who left.
  person: Person | null;
  fallback?: string;
  className?: string;
}

// Someone's name, with who they are under the pointer.
export function PersonName({ person, fallback = "Someone", className }: PersonNameProps) {
  const { handlers, card } = usePersonCard();
  if (!person) {
    return <span className={cn("truncate", className)}>{fallback}</span>;
  }
  return (
    <span className={cn("truncate", className)} {...handlers}>
      <PersonLink id={person.id} className="hover:underline">
        {person.name}
      </PersonLink>
      {card}
    </span>
  );
}
