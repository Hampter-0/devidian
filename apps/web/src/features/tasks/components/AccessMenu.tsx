import type { Task } from "@devidian/shared";
import { Building2, Check, ChevronDown, Lock, type LucideIcon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";

interface Access {
  isPublic: boolean;
  icon: LucideIcon;
  title: string;
  text: string;
}

function accessOptions(workspaceName: string): [Access, Access] {
  return [
    {
      isPublic: true,
      icon: Building2,
      title: workspaceName,
      text: "Everyone in the workspace can find and open this task.",
    },
    {
      isPublic: false,
      icon: Lock,
      title: "Members of this task and its projects",
      text: "Only people added to this task and members of its projects can find and open it.",
    },
  ];
}

// Who can open the task besides the people you add.
export function AccessMenu({ task }: { task: Task }) {
  const { actions, workspaceName } = useTaskListContext();
  const options = accessOptions(workspaceName);
  const current = options[Number(!task.isPublic)] ?? options[1];
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex h-12 w-full cursor-pointer items-center gap-2 rounded-lg border border-text-muted/40 bg-bg px-4 text-sm hover:border-text-muted/70 focus-visible:border-obsidian-500 focus-visible:outline-none">
        <current.icon className="size-4 shrink-0" />
        <span className="truncate">{current.title}</span>
        <ChevronDown className="ml-auto size-4 shrink-0" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={4}
          className="z-50 w-(--radix-dropdown-menu-trigger-width) divide-y divide-border overflow-hidden rounded-lg border border-border bg-panel-raised shadow-xl shadow-black/40"
        >
          {options.map((option) => (
            <DropdownMenu.Item
              key={option.title}
              onSelect={() => void actions.update(task, { isPublic: option.isPublic })}
              className="flex cursor-pointer items-center gap-4 px-4 py-2.5 outline-none data-[highlighted]:bg-border/70"
            >
              <Check
                className={cn("size-4 shrink-0", option !== current && "invisible")}
                aria-hidden
              />
              <option.icon className="mt-0.5 size-4 shrink-0 self-start text-text-muted" />
              <span className="-ml-2">
                <span className="block text-sm font-medium">{option.title}</span>
                <span className="block text-xs text-text-muted">{option.text}</span>
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
