import type { Person, Task } from "@devidian/shared";
import { ChevronDown, Link, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { Input } from "../../../components/ui/Input.js";
import { useTaskListContext } from "../task-list-context.js";
import { usePeople } from "../use-people.js";
import { PeopleList } from "./PeopleList.js";
import { ProjectSquare } from "./ProjectSquare.js";

function matching(people: Person[], query: string) {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    return [];
  }
  return people.filter((person) => person.name.toLowerCase().includes(needle));
}

function accessLabel(isPublic: boolean, workspaceName: string) {
  if (isPublic) {
    return `Everyone in ${workspaceName}`;
  }
  return "Only people with access";
}

// Who can open the task: people you add, its projects, or the whole workspace.
export function ShareDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { actions, urlOf, workspaceName, userId } = useTaskListContext();
  const [query, setQuery] = useState("");
  const people = usePeople();
  const found = matching(people, query);
  const isPicked = (person: Person) => task.collaborators.some(({ id }) => id === person.id);
  const assignees = task.assignees.filter((person) => !isPicked(person));

  return (
    <Dialog
      open
      title="Share task"
      onOpenChange={onClose}
      footer={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void navigator.clipboard.writeText(urlOf(task))}
        >
          <Link />
          Copy task link
        </Button>
      }
    >
      <div className="space-y-2">
        <Input
          aria-label="Add people by name"
          placeholder="Add people by name"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        {found.length > 0 && (
          <div className="max-h-48 overflow-y-auto rounded-lg border border-border p-1">
            <PeopleList
              people={found}
              isPicked={isPicked}
              onToggle={(person) => void actions.toggleCollaborator(task, person)}
            />
          </div>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="text-sm text-text-muted">Access</h3>
        <DropdownMenu
          items={[true, false].map((isPublic) => ({
            label: accessLabel(isPublic, workspaceName),
            checked: task.isPublic === isPublic,
            onSelect: () => void actions.update(task, { isPublic }),
          }))}
          trigger={
            <Button variant="secondary" size="sm">
              {accessLabel(task.isPublic, workspaceName)}
              <ChevronDown />
            </Button>
          }
        />
      </div>
      <div className="space-y-2">
        <h3 className="text-sm text-text-muted">Who has access?</h3>
        <ul className="space-y-1 text-sm">
          {task.projects.map((project) => (
            <li key={project.key} className="flex h-9 items-center gap-2.5 pl-1.5">
              <ProjectSquare color={project.color} />
              Everyone in {project.name}
            </li>
          ))}
          {assignees.map((person) => (
            <li key={person.id} className="flex h-9 items-center gap-2">
              <Avatar name={person.name} src={person.image} size="sm" />
              {person.name}
              <span className="ml-auto text-xs text-text-muted">Assignee</span>
            </li>
          ))}
          {task.collaborators.map((person) => (
            <li key={person.id} className="flex h-9 items-center gap-2">
              <Avatar name={person.name} src={person.image} size="sm" />
              {person.name}
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-7 px-2 text-xs"
                aria-label={`Remove ${person.name}`}
                onClick={() => void actions.toggleCollaborator(task, person)}
              >
                {person.id === userId && "Leave task"}
                {person.id !== userId && <X />}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
