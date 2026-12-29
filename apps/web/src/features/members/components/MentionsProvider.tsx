import type { Member, Team } from "@devidian/shared";
import { useMemo, type ReactNode } from "react";
import {
  MentionsContext,
  type FoundMention,
} from "../../../components/ui/rich-text/mention-context.js";
import { PersonCard } from "./PersonCard.js";

interface MentionsProviderProps {
  members: Member[];
  teams: Team[];
  userId: string;
  find?: (query: string) => Promise<FoundMention[]>;
  onMessage: (personId: string) => void;
  children: ReactNode;
}

// Lets every text below it name tasks and notes, and show who the people in it are.
export function MentionsProvider(props: MentionsProviderProps) {
  const { members, teams, userId, find, onMessage, children } = props;
  const value = useMemo(() => {
    function card(id: string) {
      const member = members.find((one) => one.id === id);
      if (!member) {
        return undefined;
      }
      let message: (() => void) | undefined;
      if (id !== userId && member.role !== "guest") {
        message = () => {
          onMessage(id);
        };
      }
      const theirs = teams.filter(({ memberIds }) => memberIds.includes(id));
      return <PersonCard member={member} teams={theirs} onMessage={message} />;
    }
    return { find, card };
  }, [members, teams, userId, find, onMessage]);
  return <MentionsContext.Provider value={value}>{children}</MentionsContext.Provider>;
}
