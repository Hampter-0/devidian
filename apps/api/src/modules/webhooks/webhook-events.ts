import type { Sprint, Task, WebhookEvent } from "@devidian/shared";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import type { DeliveriesRepository } from "./deliveries.repository.js";
import {
  changedParts,
  partsIn,
  taskPayload,
  type TaskPart,
  type WebhookActor,
  type WebhookPayload,
} from "./webhook-payload.js";
import type { WebhooksRepository } from "./webhooks.repository.js";

export interface WebhookDecision {
  id: string;
  question: string;
  outcome: string | null;
  reason: string | null;
}

// Hears what happens and puts it in line for the webhooks. It never gets in the way of the change
// itself.
export interface WebhookEvents {
  created: (actor: WebhookActor, taskId: string) => Promise<void>;
  updated: (actor: WebhookActor, before: Task, after: Task) => Promise<void>;
  // Something that isn't on the task itself.
  touched: (actor: WebhookActor, taskId: string, part: TaskPart) => Promise<void>;
  completed: (actor: WebhookActor, taskId: string) => Promise<void>;
  commented: (
    actor: WebhookActor,
    taskId: string,
    comment: { id: string; text: string },
  ) => Promise<void>;
  // Ask it before the task goes, and call what comes back once it is gone.
  removing: (actor: WebhookActor, taskId: string) => Promise<() => Promise<void>>;
  sprint: (
    actor: WebhookActor,
    event: "sprint.started" | "sprint.completed",
    projectId: string,
    sprint: Sprint,
  ) => Promise<void>;
  decision: (
    actor: WebhookActor,
    event: "decision.asked" | "decision.made",
    projectId: string,
    decision: WebhookDecision,
  ) => Promise<void>;
}

interface EventsParts {
  webhooks: Pick<WebhooksRepository, "listeners">;
  deliveries: Pick<DeliveriesRepository, "add" | "untried" | "rewrite" | "hurry">;
  access: Pick<TaskAccessRepository, "byId" | "projectIds">;
  tasks: Pick<TasksRepository, "find">;
  sections: Pick<SectionsRepository, "nameOf">;
  appUrl: string;
  onError: (error: unknown) => void;
}

type About = Omit<WebhookPayload, "event" | "at" | "project">;

interface Announcement extends About {
  projectIds: string[];
  subjectId: string;
}

// Everything but tasks has its page inside the project.
type Page = (key: string) => About;

// New tasks get their details right after their name, and people change several things in a row.
const SETTLES_IN = 15 * 1000;
const SETTLING: WebhookEvent[] = ["task.created", "task.changed"];

export function createWebhookEvents(parts: EventsParts): WebhookEvents {
  const { webhooks, deliveries, access, tasks, sections, appUrl, onError } = parts;

  async function announce(
    event: WebhookEvent,
    { projectIds, subjectId, ...about }: Announcement,
    { except = [], page }: { except?: string[]; page?: Page } = {},
  ) {
    const listeners = await webhooks.listeners(projectIds, event);
    const now = new Date();
    let nextAt = now;
    if (SETTLING.includes(event)) {
      nextAt = new Date(now.getTime() + SETTLES_IN);
    } else {
      await deliveries.hurry(subjectId, now);
    }
    const added = listeners
      .filter(({ webhookId }) => !except.includes(webhookId))
      .map(({ webhookId, project }) => ({
        webhookId,
        subjectId,
        nextAt,
        payload: { event, at: now.toISOString(), project, ...about, ...page?.(project.key) },
      }));
    await deliveries.add(added);
  }

  async function aboutTask(actor: WebhookActor, taskId: string): Promise<Announcement | undefined> {
    const place = await access.byId(taskId);
    const found = place && (await tasks.find(place.projectId, place.number));
    if (!found) {
      return undefined;
    }
    const section = found.sectionId && (await sections.nameOf(found.sectionId));
    return {
      projectIds: await access.projectIds(taskId),
      subjectId: taskId,
      actor: { id: actor.id, name: actor.name },
      task: taskPayload(found, section ?? null, appUrl),
    };
  }

  // Adds a change to what this person did just before. Gives the webhooks that hear it that way.
  async function joined({ subjectId, actor, task }: Announcement, changes: TaskPart[]) {
    const told: string[] = [];
    for (const { id, webhookId, payload } of await deliveries.untried(subjectId)) {
      const settling = payload.event === "task.created" || payload.event === "task.changed";
      if (!settling || payload.actor?.id !== actor?.id || told.includes(webhookId)) {
        continue;
      }
      const next = { ...payload, task };
      if (payload.event === "task.changed") {
        const all = [...(payload.changes ?? []), ...changes];
        next.changes = partsIn((part) => all.includes(part));
      }
      if (await deliveries.rewrite(id, next)) {
        told.push(webhookId);
      }
    }
    return told;
  }

  async function changed(actor: WebhookActor, taskId: string, changes: TaskPart[]) {
    const about = changes.length > 0 && (await aboutTask(actor, taskId));
    if (about) {
      const except = await joined(about, changes);
      await announce("task.changed", { ...about, changes }, { except });
    }
  }

  async function tell(event: WebhookEvent, actor: WebhookActor, taskId: string, more?: About) {
    const about = await aboutTask(actor, taskId);
    if (about) {
      await announce(event, { ...about, ...more, actor: about.actor });
    }
  }

  async function safely(work: () => Promise<void>) {
    try {
      await work();
    } catch (error) {
      onError(error);
    }
  }

  return {
    created: (actor, taskId) => safely(() => tell("task.created", actor, taskId)),
    updated: (actor, before, after) =>
      safely(async () => {
        await changed(actor, after.id, changedParts(before, after));
        if (!before.completed && after.completed) {
          await tell("task.completed", actor, after.id);
        }
        if (before.completed && !after.completed) {
          await tell("task.reopened", actor, after.id);
        }
      }),
    touched: (actor, taskId, part) => safely(() => changed(actor, taskId, [part])),
    completed: (actor, taskId) => safely(() => tell("task.completed", actor, taskId)),
    commented: (actor, taskId, comment) =>
      safely(() => tell("comment.added", actor, taskId, { actor, comment })),
    removing: async (actor, taskId) => {
      let about: Announcement | undefined;
      await safely(async () => {
        about = await aboutTask(actor, taskId);
      });
      return () =>
        safely(async () => {
          if (about) {
            await announce("task.deleted", about);
          }
        });
    },
    sprint: ({ id, name }, event, projectId, sprint) => {
      const { id: sprintId, name: title, goal, startDate, endDate } = sprint;
      const shown = { id: sprintId, name: title, goal, startDate, endDate };
      const actor = { id, name };
      const page: Page = (key) => ({
        actor,
        sprint: { ...shown, url: `${appUrl}/projects/${key}/sprints` },
      });
      const about = { projectIds: [projectId], subjectId: sprintId, actor };
      return safely(() => announce(event, about, { page }));
    },
    decision: ({ id, name }, event, projectId, decision) => {
      const actor = { id, name };
      const page: Page = (key) => ({
        actor,
        decision: {
          ...decision,
          url: `${appUrl}/projects/${key}/decisions?decision=${decision.id}`,
        },
      });
      const about = { projectIds: [projectId], subjectId: decision.id, actor };
      return safely(() => announce(event, about, { page }));
    },
  };
}
