import type { Database } from "@devidian/db";
import type { Env } from "./config/env.js";
import { createLogger, type Logger } from "./config/logger.js";
import { createAccountRepository } from "./modules/account/account.repository.js";
import { createAccountService, type AccountService } from "./modules/account/account.service.js";
import { createAvatars } from "./modules/account/avatar.js";
import { createApiTokensRepository } from "./modules/api-tokens/api-tokens.repository.js";
import {
  createApiTokensService,
  type ApiTokensService,
} from "./modules/api-tokens/api-tokens.service.js";
import { createAttachmentsRepository } from "./modules/attachments/attachments.repository.js";
import {
  createAttachmentsService,
  type AttachmentsService,
} from "./modules/attachments/attachments.service.js";
import { createAuth, type Auth } from "./modules/auth/auth.js";
import { createAuthEmails } from "./modules/email/auth-emails.js";
import { createMailer, senderAddress, sendsEmail } from "./modules/email/create-mailer.js";
import type { Mailer } from "./modules/email/mailer.js";
import { emailBrand } from "./modules/email/email-brand.js";
import { inviteEmail } from "./modules/email/templates/invite.js";
import { createInviteSignUp } from "./modules/members/invite-sign-up.js";
import { createInvitesRepository } from "./modules/members/invites.repository.js";
import { createInvitesService, type InvitesService } from "./modules/members/invites.service.js";
import { createMembersRepository } from "./modules/members/members.repository.js";
import { createMembersService, type MembersService } from "./modules/members/members.service.js";
import { createHealthRepository } from "./modules/health/health.repository.js";
import { createHealthService, type HealthService } from "./modules/health/health.service.js";
import { generateSetupCode } from "./modules/setup/setup-code.js";
import { createSetupRepository } from "./modules/setup/setup.repository.js";
import { createSetupService, type SetupService } from "./modules/setup/setup.service.js";
import { createProjectTemplatesRepository } from "./modules/project-templates/project-templates.repository.js";
import {
  createProjectTemplatesService,
  type ProjectTemplatesService,
} from "./modules/project-templates/project-templates.service.js";
import { createProjectsRepository } from "./modules/projects/projects.repository.js";
import {
  createProjectsService,
  type ProjectsService,
} from "./modules/projects/projects.service.js";
import {
  createKnownDevices,
  createSessionsRepository,
} from "./modules/sessions/sessions.repository.js";
import {
  createSessionsService,
  type SessionsService,
} from "./modules/sessions/sessions.service.js";
import { createFieldValuesRepository } from "./modules/fields/field-values.repository.js";
import {
  createFieldValuesService,
  type FieldValuesService,
} from "./modules/fields/field-values.service.js";
import { createFieldsRepository } from "./modules/fields/fields.repository.js";
import { createFieldsService, type FieldsService } from "./modules/fields/fields.service.js";
import { createReferencesRepository } from "./modules/fields/references.repository.js";
import { createLive, type Live } from "./modules/live/create-live.js";
import { createInbox, type Inbox } from "./modules/inbox/create-inbox.js";
import {
  createNotifications,
  type NotificationServices,
} from "./modules/notifications/create-notifications.js";
import { createLabelsRepository } from "./modules/labels/labels.repository.js";
import { createLabelsService, type LabelsService } from "./modules/labels/labels.service.js";
import { createSectionsRepository } from "./modules/sections/sections.repository.js";
import {
  createSectionsService,
  type SectionsService,
} from "./modules/sections/sections.service.js";
import { createNoteSearchRepository } from "./modules/search/note-search.repository.js";
import { createSearchService, type SearchService } from "./modules/search/search.service.js";
import { createTaskSearchRepository } from "./modules/search/task-search.repository.js";
import { backupDirOf } from "./modules/backups/backup-dir.js";
import { createBackupStore } from "./modules/backups/backup-store.js";
import { createBackupsService, type BackupsService } from "./modules/backups/backups.service.js";
import { createPgTools } from "./modules/backups/pg-tools.js";
import { VERSION } from "./config/version.js";
import { askRepository } from "./modules/updates/ask-repository.js";
import { createUpdatesService, type UpdatesService } from "./modules/updates/updates.service.js";
import { createCanvasRepository } from "./modules/vault/canvas.repository.js";
import { createCanvasService, type CanvasService } from "./modules/vault/canvas.service.js";
import { createFoldersRepository } from "./modules/vault/folders.repository.js";
import { createHomesRepository } from "./modules/vault/homes.repository.js";
import { createNoteCommentsRepository } from "./modules/vault/note-comments.repository.js";
import {
  createNoteCommentsService,
  type NoteCommentsService,
} from "./modules/vault/note-comments.service.js";
import { createNotesRepository } from "./modules/vault/notes.repository.js";
import { createDailyService, type DailyService } from "./modules/vault/daily.service.js";
import { createLinksService, type LinksService } from "./modules/vault/links.service.js";
import { createSettingsRepository } from "./modules/vault/settings.repository.js";
import {
  createPropertiesService,
  type PropertiesService,
} from "./modules/vault/properties.service.js";
import { createSharesRepository } from "./modules/vault/shares.repository.js";
import { createSharingService, type SharingService } from "./modules/vault/sharing.service.js";
import { createTagsRepository } from "./modules/vault/tags.repository.js";
import { createVaultFilesRepository } from "./modules/vault/vault-files.repository.js";
import {
  createVaultFilesService,
  type VaultFilesService,
} from "./modules/vault/vault-files.service.js";
import { createVaultAccess } from "./modules/vault/vault-access.js";
import { createTransfersRepository } from "./modules/vault/transfers.repository.js";
import {
  createTransfersService,
  type TransfersService,
} from "./modules/vault/transfers.service.js";
import { createFindVault } from "./modules/vault/vault-home.js";
import { createCalendarFeedRepository } from "./modules/meetings/calendar-feed.repository.js";
import {
  createCalendarFeedService,
  type CalendarFeedService,
} from "./modules/meetings/calendar-feed.service.js";
import { createMeetingInvitesRepository } from "./modules/meetings/meeting-invites.repository.js";
import {
  createMeetingInvitesService,
  type MeetingInvitesService,
} from "./modules/meetings/meeting-invites.service.js";
import { createMeetingNoticesRepository } from "./modules/meetings/meeting-notices.repository.js";
import { createMeetingsRepository } from "./modules/meetings/meetings.repository.js";
import {
  createMeetingsService,
  type MeetingsService,
} from "./modules/meetings/meetings.service.js";
import { createStickiesRepository } from "./modules/stickies/stickies.repository.js";
import {
  createStickiesService,
  type StickiesService,
} from "./modules/stickies/stickies.service.js";
import { createProjectRolesRepository } from "./modules/project-roles/project-roles.repository.js";
import { createProjectPartsRepository } from "./modules/project-parts/project-parts.repository.js";
import {
  createProjectPartsService,
  type ProjectPartsService,
} from "./modules/project-parts/project-parts.service.js";
import {
  createProjectRolesService,
  type ProjectRolesService,
} from "./modules/project-roles/project-roles.service.js";
import { createChat, type ChatServices } from "./modules/chat/create-chat.js";
import { createChatRooms } from "./modules/chat/chat-rooms.js";
import { createChatRoomsRepository } from "./modules/chat/chat-rooms.repository.js";
import { createViewsRepository } from "./modules/views/views.repository.js";
import { createViewsService, type ViewsService } from "./modules/views/views.service.js";
import { createDecisionAccess } from "./modules/polls/decision-access.js";
import { createPollAccess } from "./modules/polls/poll-access.js";
import { createPollsRepository } from "./modules/polls/polls.repository.js";
import { createPollsService, type PollsService } from "./modules/polls/polls.service.js";
import { createSendPush, type SendPush } from "./modules/push/push-sender.js";
import { createPokerRepository } from "./modules/poker/poker.repository.js";
import { createPokerService, type PokerService } from "./modules/poker/poker.service.js";
import { createTaskFileRepository } from "./modules/task-file/task-file.repository.js";
import {
  createTaskFileService,
  type TaskFileService,
} from "./modules/task-file/task-file.service.js";
import { createVaultZipRepository } from "./modules/vault-zip/vault-zip.repository.js";
import {
  createVaultZipService,
  type VaultZipService,
} from "./modules/vault-zip/vault-zip.service.js";
import { createVersionsRepository } from "./modules/vault/versions.repository.js";
import { createVersionsService, type VersionsService } from "./modules/vault/versions.service.js";
import { createVaultService, type VaultService } from "./modules/vault/vault.service.js";
import { createSprintsRepository } from "./modules/sprints/sprints.repository.js";
import { createSprintEndsRepository } from "./modules/sprints/sprint-ends.repository.js";
import { createSprintsService, type SprintsService } from "./modules/sprints/sprints.service.js";
import { createAssigneesRepository } from "./modules/tasks/assignees.repository.js";
import { createTasksRepository } from "./modules/tasks/tasks.repository.js";
import { createTasksService, type TasksService } from "./modules/tasks/tasks.service.js";
import { createMyTasksRepository } from "./modules/my-tasks/my-tasks.repository.js";
import { createCommentsService, type CommentsService } from "./modules/tasks/comments.service.js";
import { createStoriesRepository } from "./modules/tasks/stories.repository.js";
import {
  createTaskAccessRepository,
  type TaskAccessRepository,
} from "./modules/tasks/task-access.repository.js";
import { createTaskCopyRepository } from "./modules/tasks/task-copy.repository.js";
import { createTaskPresenter } from "./modules/tasks/task-presenter.js";
import { createTaskProjectsRepository } from "./modules/tasks/task-projects.repository.js";
import {
  createTaskProjectsService,
  type TaskProjectsService,
} from "./modules/tasks/task-projects.service.js";
import { createTaskSocialRepository } from "./modules/tasks/task-social.repository.js";
import {
  createTaskSocialService,
  type TaskSocialService,
} from "./modules/tasks/task-social.service.js";
import { createMyTasksService, type MyTasksService } from "./modules/my-tasks/my-tasks.service.js";
import { createTeamsRepository } from "./modules/teams/teams.repository.js";
import { createTeamsService, type TeamsService } from "./modules/teams/teams.service.js";
import { createFileStorage, type FileStorage } from "./uploads/file-storage.js";
import { createStoredFiles, type StoredFiles } from "./uploads/stored-files.js";
import { createImageStorage, type ImageStorage } from "./uploads/image-storage.js";
import {
  createRepositories,
  type RepositoryServices,
} from "./modules/repositories/create-repositories.js";
import type { AskHost } from "./modules/repositories/gitlab-host.js";
import { safeRequest } from "./network/safe-request.js";
import { createWebhooks, type WebhookServices } from "./modules/webhooks/create-webhooks.js";
import { createSendWebhook, type SendWebhook } from "./modules/webhooks/webhook-sender.js";
import { createEmailLimit } from "./modules/registration/email-limit.js";
import { createRegistrationRepository } from "./modules/registration/registration.repository.js";
import {
  createRegistrationService,
  type RegistrationService,
} from "./modules/registration/registration.service.js";
import {
  alreadyRegisteredEmail,
  confirmRegistrationEmail,
} from "./modules/email/templates/registration.js";
import { createWorkspaceRepository } from "./modules/workspace/workspace.repository.js";
import {
  createWorkspaceService,
  type WorkspaceService,
} from "./modules/workspace/workspace.service.js";
import { createTwoFactorRepository } from "./modules/two-factor/two-factor.repository.js";
import {
  createTwoFactorService,
  type TwoFactorService,
} from "./modules/two-factor/two-factor.service.js";

export interface Services
  extends NotificationServices, ChatServices, WebhookServices, RepositoryServices {
  auth: Auth;
  health: HealthService;
  setup: SetupService;
  workspace: WorkspaceService;
  imageStorage: ImageStorage;
  members: MembersService;
  invites: InvitesService;
  registration: RegistrationService;
  account: AccountService;
  twoFactor: TwoFactorService;
  apiTokens: ApiTokensService;
  teams: TeamsService;
  projects: ProjectsService;
  projectTemplates: ProjectTemplatesService;
  sessions: SessionsService;
  sections: SectionsService;
  sprints: SprintsService;
  search: SearchService;
  backups: BackupsService;
  updates: UpdatesService;
  vault: VaultService;
  canvas: CanvasService;
  poker: PokerService;
  polls: PollsService;
  stickies: StickiesService;
  views: ViewsService;
  projectRoles: ProjectRolesService;
  projectParts: ProjectPartsService;
  meetings: MeetingsService;
  meetingInvites: MeetingInvitesService;
  calendarFeed: CalendarFeedService;
  taskFile: TaskFileService;
  versions: VersionsService;
  vaultZip: VaultZipService;
  transfers: TransfersService;
  vaultFiles: VaultFilesService;
  daily: DailyService;
  links: LinksService;
  properties: PropertiesService;
  sharing: SharingService;
  noteComments: NoteCommentsService;
  labels: LabelsService;
  tasks: TasksService;
  taskProjects: TaskProjectsService;
  social: TaskSocialService;
  comments: CommentsService;
  attachments: AttachmentsService;
  files: StoredFiles;
  fileStorage: FileStorage;
  myTasks: MyTasksService;
  fields: FieldsService;
  fieldValues: FieldValuesService;
  live: Live;
  taskAccess: TaskAccessRepository;
  inbox: Inbox["inbox"];
  dailyTasks: Inbox["dailyTasks"];
}

export function createServices(
  db: Database,
  env: Env,
  logger: Logger = createLogger(env),
  mailer: Mailer = createMailer(env, logger),
  sendPush: SendPush = createSendPush(env),
  sendWebhook: SendWebhook = createSendWebhook(env.ALLOWED_PRIVATE_HOSTS),
  askHost: AskHost = (request) => safeRequest(request, env.ALLOWED_PRIVATE_HOSTS),
): Services {
  const imageStorage = createImageStorage(env.DATA_DIR);
  const tools = createPgTools(env.DATABASE_URL);
  const fileStorage = createFileStorage(env.DATA_DIR);
  const files = createStoredFiles(db, fileStorage, env.MAX_UPLOAD_MB * 1024 * 1024);
  const accountRepository = createAccountRepository(db);
  const workspace = createWorkspaceService(createWorkspaceRepository(db), imageStorage);

  const membersRepository = createMembersRepository(db);
  const invitesRepository = createInvitesRepository(db);
  const teamsRepository = createTeamsRepository(db);
  const authEmails = createAuthEmails(mailer, workspace, env);
  const registration = createRegistrationService({
    registration: createRegistrationRepository(db),
    invites: invitesRepository,
    members: membersRepository,
    limit: createEmailLimit(),
    appUrl: env.APP_URL,
    sendConfirm: async (to, url) => {
      const brand = await emailBrand(workspace, env);
      await mailer.send(confirmRegistrationEmail({ brand, to, url }));
    },
    sendAlreadyRegistered: async (to, url) => {
      const brand = await emailBrand(workspace, env);
      await mailer.send(alreadyRegisteredEmail({ brand, to, url }));
    },
  });
  const auth = createAuth(
    db,
    env,
    authEmails,
    createInviteSignUp(invitesRepository, teamsRepository, registration),
    createKnownDevices(db),
  );
  const projectsRepository = createProjectsRepository(db);
  const templatesRepository = createProjectTemplatesRepository(db);
  const sectionsRepository = createSectionsRepository(db);
  const sprintsRepository = createSprintsRepository(db);
  const tasksRepository = createTasksRepository(db);
  const labelsRepository = createLabelsRepository(db);
  const fieldsRepository = createFieldsRepository(db);
  const myTasksRepository = createMyTasksRepository(db);
  const stories = createStoriesRepository(db);
  const access = createTaskAccessRepository(db);
  const socialRepository = createTaskSocialRepository(db);
  const attachments = createAttachmentsRepository(db);
  const folders = createFoldersRepository(db);
  const homes = createHomesRepository(db);
  const notes = createNotesRepository(db);
  const shares = createSharesRepository(db);
  const tags = createTagsRepository(db);
  const settings = createSettingsRepository(db);
  const vaultOf = createFindVault({
    projects: projectsRepository,
    teams: teamsRepository,
    homes,
    folders,
    shares,
  });
  const present = createTaskPresenter(projectsRepository, access);
  const vaultAccess = createVaultAccess({
    vaultOf,
    homes,
    folders,
    notes,
    members: membersRepository,
  });
  const sprintEnds = createSprintEndsRepository(db);
  const meetingsRepository = createMeetingsRepository(db);
  const meetingNotices = createMeetingNoticesRepository(db, meetingsRepository);
  const roomsRepository = createChatRoomsRepository(db);
  const chats = createChatRooms({
    rooms: roomsRepository,
    projects: projectsRepository,
    teams: teamsRepository,
  });
  const decisions = createDecisionAccess(db, projectsRepository);
  const pollsRepository = createPollsRepository(db);
  const notifications = createNotifications(db, {
    env,
    logger,
    mailer,
    sendPush,
    workspace,
    access,
    vaultAccess,
    sprints: sprintEnds,
    meetings: meetingNotices,
    chats,
    decisions,
  });
  const live = createLive(db, { projects: projectsRepository, vaultOf, chats });
  const { inbox, dailyTasks, notices, noteNotices, ...inboxParts } = createInbox(db, {
    access,
    members: membersRepository,
    people: notifications.people,
    collaborators: socialRepository.collaborators,
    vaultAccess,
    sprints: sprintEnds,
    meetingNotices,
    chats,
    decisions,
    onAdded: live.hub.notified,
  });
  const webhooks = createWebhooks(db, {
    env,
    logger,
    send: sendWebhook,
    projects: projectsRepository,
    access,
    tasks: tasksRepository,
    sections: sectionsRepository,
  });
  const { events } = webhooks;
  const invites = createInvitesService({
    invites: invitesRepository,
    members: membersRepository,
    teams: teamsRepository,
    workspace,
    auth,
    appUrl: env.APP_URL,
    sendInvite: async (email) => {
      await mailer.send(inviteEmail({ ...email, brand: await emailBrand(workspace, env) }));
    },
  });

  const assignees = createAssigneesRepository(db);
  const tasks = createTasksService({
    projects: projectsRepository,
    tasks: tasksRepository,
    assignees,
    sections: sectionsRepository,
    sprints: sprintsRepository,
    labels: labelsRepository,
    access,
    copies: createTaskCopyRepository(db),
    stories,
    present,
    notices,
    events,
  });

  return {
    ...notifications.services,
    ...webhooks.services,
    ...createRepositories(db, {
      env,
      logger,
      ask: askHost,
      projects: projectsRepository,
      sections: sectionsRepository,
      access,
      tasks,
      stories,
      hub: live.hub,
    }),
    ...createChat(db, {
      chats,
      rooms: roomsRepository,
      polls: pollsRepository,
      tasks,
      access,
      attachments,
      files,
      hub: live.hub,
      notify: inboxParts.notify,
      inbox: inboxParts.repository,
      appUrl: env.APP_URL,
    }),
    auth,
    polls: createPollsService({
      polls: pollsRepository,
      access: createPollAccess({
        polls: pollsRepository,
        projects: projectsRepository,
        chats,
        vaultOf,
        hub: live.hub,
      }),
      projects: projectsRepository,
      live: live.repository,
      vaultOf,
      notify: inboxParts.notify,
      events,
    }),
    views: createViewsService({
      views: createViewsRepository(db),
      projects: projectsRepository,
      tasks: tasksRepository,
      personal: myTasksRepository,
      present,
    }),
    projectParts: createProjectPartsService(projectsRepository, createProjectPartsRepository(db)),
    projectRoles: createProjectRolesService(
      createProjectRolesRepository(db),
      projectsRepository,
      assignees,
    ),
    health: createHealthService(createHealthRepository(db)),
    setup: createSetupService(createSetupRepository(db), env.SETUP_TOKEN ?? generateSetupCode()),
    workspace,
    imageStorage,
    members: createMembersService(membersRepository, teamsRepository, auth),
    teams: createTeamsService(teamsRepository),
    projects: createProjectsService(projectsRepository, templatesRepository),
    projectTemplates: createProjectTemplatesService(templatesRepository, projectsRepository),
    sections: createSectionsService(projectsRepository, sectionsRepository),
    backups: createBackupsService({
      store: createBackupStore({ dataDir: env.DATA_DIR, backupDir: backupDirOf(env), tools }),
      tools,
      kept: env.BACKUPS_KEPT,
      time: env.BACKUP_TIME,
      onError: (error) => {
        logger.error(error, "could not make a backup");
      },
    }),
    updates: createUpdatesService({
      channel: env.DEVIDIAN_CHANNEL,
      version: VERSION,
      commit: env.DEVIDIAN_COMMIT,
      ask: askRepository,
      onError: (error) => {
        logger.warn(error, "could not check for updates");
      },
    }),
    vault: createVaultService({
      vaultOf,
      homes,
      folders,
      notes,
      tags,
      settings,
      notices: noteNotices,
    }),
    search: createSearchService({
      tasks: createTaskSearchRepository(db),
      notes: createNoteSearchRepository(db),
      projects: projectsRepository,
      access,
      shares,
      homes,
      vaultOf,
    }),
    transfers: createTransfersService({
      vaultOf,
      folders,
      notes,
      transfers: createTransfersRepository(db),
    }),
    meetings: createMeetingsService({
      projects: projectsRepository,
      meetings: meetingsRepository,
      notices: meetingNotices,
      people: notifications.people,
    }),
    meetingInvites: createMeetingInvitesService({
      meetings: meetingsRepository,
      invites: createMeetingInvitesRepository(db),
      people: notifications.people,
      mailer,
      brand: () => emailBrand(workspace, env),
      from: senderAddress(env),
      onError: (error) => {
        logger.error(error, "could not send a meeting invitation");
      },
    }),
    calendarFeed: createCalendarFeedService({
      feeds: createCalendarFeedRepository(db),
      meetings: meetingsRepository,
      access,
      workspace,
      appUrl: env.APP_URL,
    }),
    poker: createPokerService(projectsRepository, access, createPokerRepository(db)),
    taskFile: createTaskFileService(projectsRepository, createTaskFileRepository(db)),
    vaultZip: createVaultZipService({
      vaultOf,
      homes,
      folders,
      notes,
      contents: createVaultZipRepository(db),
      storage: fileStorage,
      files,
    }),
    versions: createVersionsService({ vaultOf, notes, versions: createVersionsRepository(db) }),
    canvas: createCanvasService({ vaultOf, notes, canvases: createCanvasRepository(db) }),
    links: createLinksService({ vaultOf, notes }),
    daily: createDailyService({ vaultOf, folders, notes, settings }),
    properties: createPropertiesService({ vaultOf, notes, tags }),
    sharing: createSharingService({
      vaultOf,
      homes,
      folders,
      notes,
      shares,
      members: membersRepository,
      teams: teamsRepository,
      notices: noteNotices,
    }),
    noteComments: createNoteCommentsService({
      vaultOf,
      notes,
      comments: createNoteCommentsRepository(db),
      notices: noteNotices,
    }),
    vaultFiles: createVaultFilesService({
      vaultOf,
      vaultFiles: createVaultFilesRepository(db),
      notes,
      files,
    }),
    sprints: createSprintsService(projectsRepository, sprintsRepository, events),
    labels: createLabelsService(projectsRepository, labelsRepository),
    tasks,
    stickies: createStickiesService({
      projects: projectsRepository,
      stickies: createStickiesRepository(db),
      tasks,
      access,
    }),
    taskProjects: createTaskProjectsService({
      projects: projectsRepository,
      sections: sectionsRepository,
      access,
      myTasks: myTasksRepository,
      taskProjects: createTaskProjectsRepository(db),
      stories,
      collaborators: socialRepository.collaborators,
      events,
    }),
    social: createTaskSocialService({
      access,
      social: socialRepository,
      stories,
      members: membersRepository,
      tasks: tasksRepository,
      notices,
      events,
    }),
    comments: createCommentsService({
      access,
      social: socialRepository,
      stories,
      members: membersRepository,
      notices,
      events,
      attachments,
    }),
    attachments: createAttachmentsService({
      attachments,
      files,
      access,
      collaborators: socialRepository.collaborators,
      notices,
      events,
    }),
    files,
    fileStorage,
    live,
    taskAccess: access,
    inbox,
    dailyTasks,
    myTasks: createMyTasksService(
      tasksRepository,
      sectionsRepository,
      myTasksRepository,
      access,
      present,
    ),
    fields: createFieldsService(projectsRepository, fieldsRepository),
    fieldValues: createFieldValuesService(
      projectsRepository,
      fieldsRepository,
      createFieldValuesRepository(db),
      createReferencesRepository(db),
      tasksRepository,
      access,
      present,
      notices,
      events,
    ),
    sessions: createSessionsService(auth, createSessionsRepository(db)),
    invites,
    registration,
    twoFactor: createTwoFactorService(createTwoFactorRepository(db), sendsEmail(env)),
    apiTokens: createApiTokensService({
      tokens: createApiTokensRepository(db),
      sendCreated: authEmails.sendApiTokenCreated,
      onError: (error) => {
        logger.error(error, "could not send an email about a new token");
      },
    }),
    account: createAccountService({
      auth,
      members: membersRepository,
      repository: accountRepository,
      avatars: createAvatars(accountRepository, imageStorage),
      emails: authEmails,
    }),
  };
}
