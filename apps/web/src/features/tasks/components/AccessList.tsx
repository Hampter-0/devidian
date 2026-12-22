import type { Person, Task } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { ProjectIcon } from "../../../components/ui/ProjectIcon.js";
import { useTaskListContext } from "../task-list-context.js";
import { usePeople } from "../use-people.js";

const ROW = "flex min-h-12 items-center gap-3 py-1";

function ProjectRows({ task }: { task: Task }) {
  const { projects } = useTaskListContext();
  function accessOf(projectKey: string) {
    if (projects.find(({ key }) => key === projectKey)?.isPrivate) {
      return "Private";
    }
    return "Everyone in the project";
  }
  return task.projects.map(({ key, name, color }) => (
    <li key={key} className={ROW}>
      <ProjectIcon project={{ name, color }} size="md" />
      <span className="min-w-0">
        <Link
          to="/projects/$key"
          params={{ key }}
          className="block truncate text-sm hover:underline"
        >
          {name}
        </Link>
        <span className="block text-xs text-text-muted">{accessOf(key)}</span>
      </span>
    </li>
  ));
}

function LeaveButton({ task, person }: { task: Task; person: Person }) {
  const { actions, userId } = useTaskListContext();
  const added = task.collaborators.some(({ id }) => id === person.id);
  const assigned = task.assignees.some(({ id }) => id === person.id);
  const isMe = person.id === userId;
  let label = `Remove ${person.name}`;
  if (isMe) {
    label = "Leave task";
  }
  if (!isMe && !added) {
    return <span className="ml-auto shrink-0 text-xs text-text-muted">Assignee</span>;
  }
  return (
    <Button
      variant="secondary"
      size="sm"
      className="ml-auto h-7 bg-bg px-2 text-xs font-normal"
      // The assignee stays on the task.
      disabled={isMe && assigned}
      aria-label={label}
      onClick={() => void actions.toggleCollaborator(task, person)}
    >
      {isMe && "Leave task"}
      {!isMe && "Remove"}
    </Button>
  );
}

// The projects and people that can open the task.
export function AccessList({ task }: { task: Task }) {
  const colleagues = usePeople();
  const others = task.collaborators.filter(
    ({ id }) => !task.assignees.some((person) => person.id === id),
  );
  const people = [...task.assignees, ...others];
  return (
    <div className="divide-y divide-border">
      {task.projects.length > 0 && (
        <ul className="pb-2">
          <ProjectRows task={task} />
        </ul>
      )}
      {people.length > 0 && (
        <ul className="pt-1 first:pt-0">
          {people.map((person) => (
            <li key={person.id} className={ROW}>
              <span aria-hidden className="flex">
                <Avatar name={person.name} src={person.image} size="sm" className="size-7" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm">{person.name}</span>
                <span className="block truncate text-xs text-text-muted">
                  {colleagues.find(({ id }) => id === person.id)?.email}
                </span>
              </span>
              <LeaveButton task={task} person={person} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
