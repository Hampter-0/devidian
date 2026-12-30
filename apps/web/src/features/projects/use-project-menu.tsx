import type { Project, SessionUser } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import {
  Archive,
  Copy,
  LayoutTemplate,
  Link,
  Palette,
  Pin,
  PinOff,
  Settings,
  SquareArrowOutUpRight,
  Trash2,
} from "lucide-react";
import type { ContextMenuGroups } from "../../components/ui/ContextMenu.js";
import type { DropdownMenuItem } from "../../components/ui/DropdownMenu.js";
import { showProblem, showToast } from "../../components/ui/toasts.js";
import { reasonOf } from "../../lib/api.js";
import { setProjectPinned, updateProject } from "./projects.api.js";

export interface AskedProject {
  kind: "details" | "duplicate" | "template" | "delete";
  project: Project;
}

interface MenuActions {
  ask: (asked: AskedProject) => void;
  // Closes the menu of a phone that the projects are in.
  onNavigate?: () => void;
}

const mayDelete = (user: SessionUser, project: Project) =>
  project.createdById === user.id || user.role === "owner" || user.role === "admin";

// What a right-click on a project offers.
export function useProjectMenu(user: SessionUser, { ask, onNavigate }: MenuActions) {
  const router = useRouter();

  async function change(work: Promise<unknown>, done: string) {
    try {
      await work;
      await router.invalidate();
      showToast(done);
    } catch (error) {
      showProblem(reasonOf(error));
    }
  }

  function pinItem({ key, pinned }: Project): DropdownMenuItem {
    if (pinned) {
      return {
        label: "Unpin",
        icon: <PinOff />,
        onSelect: () => void change(setProjectPinned(key, false), "Project unpinned"),
      };
    }
    return {
      label: "Pin",
      icon: <Pin />,
      onSelect: () => void change(setProjectPinned(key, true), "Project pinned"),
    };
  }

  return (project: Project): ContextMenuGroups => {
    const url = `${window.location.origin}/projects/${project.key}`;
    const dialog = (kind: AskedProject["kind"]) => () => {
      ask({ kind, project });
    };
    const leaving: DropdownMenuItem[] = [
      {
        label: "Archive",
        icon: <Archive />,
        onSelect: () =>
          void change(updateProject(project.key, { archived: true }), "Project archived"),
      },
    ];
    if (mayDelete(user, project)) {
      leaving.push({
        label: "Delete",
        icon: <Trash2 />,
        danger: true,
        onSelect: dialog("delete"),
      });
    }
    return [
      [
        {
          label: "Open in new tab",
          icon: <SquareArrowOutUpRight />,
          onSelect: () => window.open(url, "_blank", "noopener"),
        },
        {
          label: "Copy link",
          icon: <Link />,
          onSelect: () => void navigator.clipboard.writeText(url),
        },
      ],
      [
        pinItem(project),
        { label: "Name and colour", icon: <Palette />, onSelect: dialog("details") },
        { label: "Duplicate", icon: <Copy />, onSelect: dialog("duplicate") },
        { label: "Save as template", icon: <LayoutTemplate />, onSelect: dialog("template") },
        {
          label: "Settings",
          icon: <Settings />,
          onSelect: () => {
            onNavigate?.();
            void router.navigate({
              to: "/projects/$key/settings",
              params: { key: project.key },
            });
          },
        },
      ],
      leaving,
    ];
  };
}
