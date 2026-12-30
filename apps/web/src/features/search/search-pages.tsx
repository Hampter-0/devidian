import type { Team } from "@devidian/shared";
import {
  Archive,
  BadgeCheck,
  Bell,
  Building2,
  CircleArrowUp,
  CheckSquare,
  Home,
  Inbox,
  Layers,
  MessageCircle,
  LayoutTemplate,
  Share2,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { VaultIcon } from "../../components/ui/VaultIcon.js";
import type { SearchItem } from "./search-items.js";

interface PagesInput {
  workspaceName: string;
  isAdmin: boolean;
  // The teams this person is in.
  teams: Pick<Team, "id" | "name">[];
}

function page(href: string, label: string, icon: ReactNode, keywords = ""): SearchItem {
  return { id: `page-${href}`, kind: "page", label, icon, keywords, target: { href } };
}

// The pages of the app, to go to by name.
export function searchPages({ workspaceName, isAdmin, teams }: PagesInput) {
  const pages = [
    page("/", "Home", <Home />),
    page("/inbox", "Inbox", <Inbox />, "notifications"),
    page("/chat", "Chat", <MessageCircle />, "messages direct channels"),
    page("/my-tasks", "My tasks", <CheckSquare />),
    page("/views", "Views", <Layers />, "all tasks filters"),
    page("/vault", "My vault", <VaultIcon />, "notes"),
    page("/vault/company", `${workspaceName} vault`, <VaultIcon />, "company notes"),
    ...teams.map(({ id, name }) =>
      page(`/vault/teams/${id}`, `${name} vault`, <VaultIcon />, "team notes"),
    ),
    page("/vault/shared", "Shared with me", <Share2 />, "vault notes"),
    page("/projects/archived", "Archived projects", <Archive />),
    page("/settings/account", "Account", <UserRound />, "settings profile password"),
    page("/settings/notifications", "Notifications", <Bell />, "settings email reminders"),
    page("/settings/members", "Members", <Users />, "settings people invite"),
    page("/settings/teams", "Teams", <UsersRound />, "settings"),
    page("/settings/roles", "Roles", <BadgeCheck />, "settings project scrum master"),
    page("/settings/templates", "Templates", <LayoutTemplate />, "settings project"),
  ];
  if (isAdmin) {
    pages.push(page("/settings/workspace", "Workspace", <Building2 />, "settings name logo"));
    pages.push(page("/settings/updates", "Updates", <CircleArrowUp />, "settings version release"));
  }
  return pages;
}
