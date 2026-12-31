import { fastify } from "fastify";
import type { Env } from "./config/env.js";
import { createLogger, type Logger } from "./config/logger.js";
import { registerAccountRoutes } from "./modules/account/account.routes.js";
import { registerApiTokensRoutes } from "./modules/api-tokens/api-tokens.routes.js";
import { registerTokenSignIn } from "./modules/api-tokens/token-sign-in.js";
import { registerAttachmentsRoutes } from "./modules/attachments/attachments.routes.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { registerChatRoutes } from "./modules/chat/chat.routes.js";
import { registerConfigRoutes } from "./modules/config/config.routes.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerRegistrationRoutes } from "./modules/registration/registration.routes.js";
import { registerInvitesRoutes } from "./modules/members/invites.routes.js";
import { registerMcpRoutes } from "./modules/mcp/mcp.routes.js";
import { registerMembersRoutes } from "./modules/members/members.routes.js";
import { registerPullsRoutes } from "./modules/repositories/pulls.routes.js";
import { registerRepoEventsRoutes } from "./modules/repositories/repo-events.routes.js";
import { registerRepositoriesRoutes } from "./modules/repositories/repositories.routes.js";
import { registerSessionsRoutes } from "./modules/sessions/sessions.routes.js";
import { registerSetupRoutes } from "./modules/setup/setup.routes.js";
import { registerProjectsRoutes } from "./modules/projects/projects.routes.js";
import { registerFieldsRoutes } from "./modules/fields/fields.routes.js";
import { registerInboxRoutes } from "./modules/inbox/inbox.routes.js";
import { registerNotificationSettingsRoutes } from "./modules/notifications/notification-settings.routes.js";
import { registerPushRoutes } from "./modules/push/push.routes.js";
import { registerTaskRemindersRoutes } from "./modules/notifications/task-reminders.routes.js";
import { registerUnsubscribeRoutes } from "./modules/notifications/unsubscribe.routes.js";
import { registerLive } from "./modules/live/live.routes.js";
import { trustedOrigins } from "./modules/auth/auth.js";
import { registerLabelsRoutes } from "./modules/labels/labels.routes.js";
import { registerSectionsRoutes } from "./modules/sections/sections.routes.js";
import { registerProjectTemplatesRoutes } from "./modules/project-templates/project-templates.routes.js";
import { registerSearchRoutes } from "./modules/search/search.routes.js";
import { registerBackupsRoutes } from "./modules/backups/backups.routes.js";
import { registerUpdatesRoutes } from "./modules/updates/updates.routes.js";
import { registerMeetingsRoutes } from "./modules/meetings/meetings.routes.js";
import { registerStickiesRoutes } from "./modules/stickies/stickies.routes.js";
import { registerPollsRoutes } from "./modules/polls/polls.routes.js";
import { registerPokerRoutes } from "./modules/poker/poker.routes.js";
import { registerTaskFileRoutes } from "./modules/task-file/task-file.routes.js";
import { registerVaultRoutes } from "./modules/vault/vault.routes.js";
import { registerSprintsRoutes } from "./modules/sprints/sprints.routes.js";
import { registerCommentsRoutes } from "./modules/tasks/comments.routes.js";
import { registerTaskExtrasRoutes } from "./modules/tasks/task-extras.routes.js";
import { registerTasksRoutes } from "./modules/tasks/tasks.routes.js";
import { registerMyTasksRoutes } from "./modules/my-tasks/my-tasks.routes.js";
import { registerProjectPartsRoutes } from "./modules/project-parts/project-parts.routes.js";
import { registerProjectRolesRoutes } from "./modules/project-roles/project-roles.routes.js";
import { registerViewsRoutes } from "./modules/views/views.routes.js";
import { registerTeamsRoutes } from "./modules/teams/teams.routes.js";
import { registerWebhooksRoutes } from "./modules/webhooks/webhooks.routes.js";
import { registerWorkspaceRoutes } from "./modules/workspace/workspace.routes.js";
import { registerTwoFactorRoutes } from "./modules/two-factor/two-factor.routes.js";
import { registerWebApp } from "./plugins/web-app.js";
import type { Services } from "./services.js";
import { registerImageParser } from "./uploads/image-parser.js";

export async function buildServer(
  env: Env,
  services: Services,
  logger: Logger = createLogger(env),
) {
  const app = fastify({ loggerInstance: logger });

  registerImageParser(app);
  registerTokenSignIn(app, services.apiTokens);
  registerLive(app, {
    ...services,
    origins: trustedOrigins(env).map((url) => new URL(url).origin),
  });
  registerHealthRoutes(app, services.health);
  registerAuthRoutes(app, services.auth);
  registerConfigRoutes(app, env);
  registerSetupRoutes(app, services.setup);
  registerWorkspaceRoutes(app, services.workspace, services.imageStorage, services.auth);
  registerMembersRoutes(app, services.members, services.auth);
  registerAccountRoutes(app, services.account, services.imageStorage, services.auth);
  registerTwoFactorRoutes(app, services.twoFactor, services.auth);
  registerTeamsRoutes(app, services.teams, services.auth);
  registerSessionsRoutes(app, services.sessions, services.auth);
  registerSectionsRoutes(app, services.sections, services.auth);
  registerBackupsRoutes(app, services.backups, services.auth);
  registerUpdatesRoutes(app, services.updates, services.auth);
  registerMeetingsRoutes(app, services);
  registerStickiesRoutes(app, services.stickies, services.auth);
  registerPollsRoutes(app, services.polls, services.auth);
  registerPokerRoutes(app, services.poker, services.auth);
  registerTaskFileRoutes(app, services.taskFile, services.auth);
  registerVaultRoutes(app, services);
  registerProjectTemplatesRoutes(app, services.projectTemplates, services.auth);
  registerSearchRoutes(app, services.search, services.auth);
  registerSprintsRoutes(app, services.sprints, services.auth);
  registerLabelsRoutes(app, services.labels, services.auth);
  registerFieldsRoutes(app, services.fields, services.fieldValues, services.auth);
  registerTasksRoutes(app, services.tasks, services.auth);
  registerTaskExtrasRoutes(app, services, services.auth);
  registerCommentsRoutes(app, services.comments, services.auth);
  registerAttachmentsRoutes(app, services);
  registerChatRoutes(app, services);
  registerInboxRoutes(app, services.inbox, services.auth);
  registerNotificationSettingsRoutes(app, services.notificationSettings, services.auth);
  registerPushRoutes(app, services.push, services.auth);
  registerTaskRemindersRoutes(app, services.taskReminders, services.auth);
  registerUnsubscribeRoutes(app, services.unsubscribe);
  registerMyTasksRoutes(app, services.myTasks, services.auth);
  registerViewsRoutes(app, services.views, services.auth);
  registerWebhooksRoutes(app, services.webhooks, services.auth);
  registerRepositoriesRoutes(app, services);
  registerPullsRoutes(app, services);
  registerRepoEventsRoutes(app, { ...services, store: services.repositoriesStore });
  registerApiTokensRoutes(app, services.apiTokens, services.auth);
  registerMcpRoutes(app, {
    auth: services.auth,
    appUrl: env.APP_URL,
    hub: services.live.hub,
  });
  registerProjectPartsRoutes(app, services.projectParts, services.auth);
  registerProjectRolesRoutes(app, services.projectRoles, services.auth);
  registerProjectsRoutes(app, services.projects, services.auth);
  registerRegistrationRoutes(app, services.registration, services.auth);
  registerInvitesRoutes(app, services.invites, services.auth, env.APP_URL.startsWith("https:"));

  if (env.WEB_DIST_DIR) {
    await registerWebApp(app, {
      root: env.WEB_DIST_DIR,
      appUrl: env.APP_URL,
      workspace: services.workspace,
    });
  }

  return app;
}
