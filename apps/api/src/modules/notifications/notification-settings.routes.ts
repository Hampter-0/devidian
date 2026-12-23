import {
  notificationChangesSchema,
  timezoneSchema,
  type NotificationChangesInput,
  type NotificationSettingsPage,
  type SessionUser,
} from "@devidian/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Auth } from "../auth/auth.js";
import { requireRole, signedInUser } from "../auth/require-role.js";
import type { NotificationSettingsService } from "./notification-settings.service.js";

interface SettingsOf {
  get: (actor: SessionUser) => Promise<NotificationSettingsPage>;
  change: (
    actor: SessionUser,
    changes: NotificationChangesInput,
  ) => Promise<NotificationSettingsPage>;
  reset: (actor: SessionUser) => Promise<NotificationSettingsPage>;
}

const timezoneBody = z.object({ timezone: timezoneSchema });

export function registerNotificationSettingsRoutes(
  app: FastifyInstance,
  settings: NotificationSettingsService,
  auth: Auth,
) {
  const signedIn = { preHandler: requireRole(auth, ["owner", "admin", "member", "guest"]) };
  const adminsOnly = { preHandler: requireRole(auth, ["owner", "admin"]) };

  function register(url: string, options: typeof signedIn, { get, change, reset }: SettingsOf) {
    app.get(url, options, (request) => get(signedInUser(request)));
    app.patch(url, options, async (request, reply) => {
      const body = notificationChangesSchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ message: z.prettifyError(body.error) });
      }
      return change(signedInUser(request), body.data);
    });
    app.delete(url, options, (request) => reset(signedInUser(request)));
  }

  register("/api/notification-settings", signedIn, settings);
  register("/api/workspace/notification-settings", adminsOnly, {
    get: () => settings.defaults.get(),
    change: (_actor, changes) => settings.defaults.change(changes),
    reset: () => settings.defaults.reset(),
  });

  app.put("/api/notification-settings/timezone", signedIn, async (request, reply) => {
    const body = timezoneBody.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ message: z.prettifyError(body.error) });
    }
    await settings.setBrowserTimezone(signedInUser(request), body.data.timezone);
    return reply.code(204).send();
  });
}
