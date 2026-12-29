import { Link } from "@tanstack/react-router";
import { useContext, type ReactNode } from "react";
import { MentionsContext } from "./mention-context.js";

interface PersonLinkProps {
  id: string;
  children: ReactNode;
  className?: string;
  mention?: boolean;
}

// A name that leads to the profile; only text for who can't open those.
export function PersonLink({ id, children, className, mention }: PersonLinkProps) {
  const { card } = useContext(MentionsContext);
  if (!card?.(id)) {
    return (
      <span className={className} data-mention={mention}>
        {children}
      </span>
    );
  }
  return (
    <Link
      to="/people/$id"
      params={{ id }}
      className={className}
      data-mention={mention}
      data-person={id}
    >
      {children}
    </Link>
  );
}
