import type { Section, Task } from "@devidian/shared";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { listSections } from "../sections.api.js";
import { useTaskListContext } from "../task-list-context.js";

interface ProjectSectionMenuProps {
  task: Task;
  project: Task["projects"][number];
}

function useProjectSections(projectKey: string) {
  const context = useTaskListContext();
  const [loaded, setLoaded] = useState<Section[]>([]);
  const own = projectKey === context.projectKey;
  useEffect(() => {
    if (own) {
      return;
    }
    let active = true;
    listSections(projectKey)
      .then((sections) => {
        if (active) {
          setLoaded(sections);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [own, projectKey]);
  if (own) {
    return context.sections.list;
  }
  return loaded;
}

// Where the task is in one of its projects.
export function ProjectSectionMenu({ task, project }: ProjectSectionMenuProps) {
  const { actions, projectKey } = useTaskListContext();
  const sections = useProjectSections(project.key);
  if (sections.length === 0) {
    return null;
  }
  const own = project.key === projectKey;
  let current = project.sectionId;
  if (own) {
    current = task.sectionId;
  }

  function move(sectionId: string | null) {
    if (own) {
      return actions.moveToSection(task, sectionId);
    }
    return actions.setProjectSection(task, project.key, sectionId);
  }

  const name = sections.find((section) => section.id === current)?.name ?? "No section";
  const targets = [{ id: null, name: "No section" }, ...sections];
  return (
    <DropdownMenu
      items={targets.map((section) => ({
        label: section.name,
        checked: section.id === current,
        onSelect: () => void move(section.id),
      }))}
      trigger={
        <button
          type="button"
          aria-label={`Section in ${project.name}`}
          className="flex min-w-0 cursor-pointer items-center gap-1 rounded px-1.5 py-1 text-sm text-text-muted hover:bg-panel-raised hover:text-text"
        >
          <span className="truncate">{name}</span>
          <ChevronDown className="size-3.5 shrink-0" />
        </button>
      }
    />
  );
}
