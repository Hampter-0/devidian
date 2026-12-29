import {
  and,
  asc,
  eq,
  exists,
  inArray,
  isNull,
  or,
  project,
  projectMember,
  projectTeam,
  sql,
  teamMember,
  user,
  webhook,
  webhookDelivery,
  type Database,
} from "@devidian/db";
import type { CreateWebhookInput, Person, WebhookEvent, WebhookKind } from "@devidian/shared";

export interface WebhookRow {
  id: string;
  // Null for one of the workspace.
  projectKey: string | null;
  createdById: string | null;
  name: string;
  kind: WebhookKind;
  url: string;
  secret: string;
  events: WebhookEvent[];
  active: boolean;
  creator: Person | null;
  last: { ok: boolean; at: string } | null;
}

export interface NewWebhook extends CreateWebhookInput {
  projectId: string | null;
  createdById: string;
  secret: string;
}

export type WebhookChanges = Partial<CreateWebhookInput & { active: boolean; secret: string }>;

export interface Listener {
  webhookId: string;
  project: { key: string; name: string };
}

export interface WebhooksRepository {
  // Those of a project, or of the workspace for null.
  list: (projectId: string | null) => Promise<WebhookRow[]>;
  find: (id: string) => Promise<WebhookRow | undefined>;
  create: (input: NewWebhook) => Promise<string>;
  update: (id: string, changes: WebhookChanges) => Promise<void>;
  remove: (id: string) => Promise<void>;
  // Who wants to hear about something in one of these projects.
  listeners: (projectIds: string[], event: WebhookEvent) => Promise<Listener[]>;
}

const lastDelivery = sql<{ ok: boolean; at: string } | null>`(
  select json_build_object('ok', ${webhookDelivery.state} = 'sent', 'at', ${webhookDelivery.triedAt})
  from ${webhookDelivery}
  where ${webhookDelivery.webhookId} = ${webhook.id} and ${webhookDelivery.triedAt} is not null
  order by ${webhookDelivery.triedAt} desc limit 1
)`;

export function createWebhooksRepository(db: Database): WebhooksRepository {
  async function select(where: ReturnType<typeof eq>): Promise<WebhookRow[]> {
    const rows = await db
      .select({
        webhook,
        projectKey: project.key,
        creator: { id: user.id, name: user.name, image: user.image },
        last: lastDelivery,
      })
      .from(webhook)
      .leftJoin(project, eq(project.id, webhook.projectId))
      .leftJoin(user, eq(user.id, webhook.createdById))
      .where(where)
      .orderBy(asc(webhook.createdAt));
    return rows.map(({ webhook: row, last, ...rest }) => ({
      ...row,
      ...rest,
      events: row.events as WebhookEvent[],
      last: last && { ok: last.ok, at: new Date(last.at).toISOString() },
    }));
  }

  // One for the workspace goes by what the admin who made it can see now.
  function seenByCreator() {
    const direct = db
      .select({ one: projectMember.projectId })
      .from(projectMember)
      .where(and(eq(projectMember.projectId, project.id), eq(projectMember.userId, user.id)));
    const throughTeam = db
      .select({ one: projectTeam.projectId })
      .from(projectTeam)
      .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
      .where(and(eq(projectTeam.projectId, project.id), eq(teamMember.userId, user.id)));
    return and(
      isNull(webhook.projectId),
      inArray(user.role, ["owner", "admin"]),
      or(exists(direct), exists(throughTeam)),
    );
  }

  return {
    list: (projectId) => {
      if (projectId === null) {
        return select(isNull(webhook.projectId));
      }
      return select(eq(webhook.projectId, projectId));
    },
    find: async (id) => (await select(eq(webhook.id, id)))[0],
    create: async (input) => {
      const [row] = await db.insert(webhook).values(input).returning({ id: webhook.id });
      if (!row) {
        throw new Error("Could not create the webhook");
      }
      return row.id;
    },
    update: async (id, changes) => {
      await db
        .update(webhook)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(webhook.id, id));
    },
    remove: async (id) => {
      await db.delete(webhook).where(eq(webhook.id, id));
    },
    listeners: async (projectIds, event) => {
      if (projectIds.length === 0) {
        return [];
      }
      const rows = await db
        .select({
          webhookId: webhook.id,
          projectId: project.id,
          project: { key: project.key, name: project.name },
        })
        .from(webhook)
        .leftJoin(user, eq(user.id, webhook.createdById))
        .innerJoin(project, or(eq(project.id, webhook.projectId), seenByCreator()))
        .where(
          and(
            webhook.active,
            sql`${event} = any(${webhook.events})`,
            inArray(project.id, projectIds),
            // Nobody hears about someone's own tasks.
            isNull(project.ownerId),
          ),
        );
      // Something in several projects is still one thing to hear about.
      const ordered = projectIds.flatMap((id) => rows.filter((row) => row.projectId === id));
      const first = new Map<string, Listener>();
      for (const { webhookId, project: about } of ordered) {
        if (!first.has(webhookId)) {
          first.set(webhookId, { webhookId, project: about });
        }
      }
      return [...first.values()];
    },
  };
}
