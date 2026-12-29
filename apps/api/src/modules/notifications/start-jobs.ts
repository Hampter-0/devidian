import type { FastifyInstance } from "fastify";
import type { Services } from "../../services.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

function repeat(app: FastifyInstance, name: string, every: number, job: () => Promise<void>) {
  let running = false;
  async function run() {
    // A slow round isn't joined by the next one.
    if (running) {
      return;
    }
    running = true;
    try {
      await job();
    } catch (error) {
      app.log.error(error, `could not run the job "${name}"`);
    }
    running = false;
  }
  const timer = setInterval(() => void run(), every);
  app.addHook("onClose", (_instance, done) => {
    clearInterval(timer);
    done();
  });
  void run();
}

type JobServices = Pick<
  Services,
  | "attachments"
  | "backups"
  | "chatFiles"
  | "meetingInvites"
  | "vaultFiles"
  | "versions"
  | "projectTemplates"
  | "dailyTasks"
  | "reminders"
  | "notificationMail"
  | "push"
  | "webhookDelivery"
  | "repoSync"
>;

// Mornings and reminders come at a different time in every time zone, so these look often.
export function startJobs(app: FastifyInstance, services: JobServices) {
  repeat(app, "daily tasks", 10 * MINUTE, () => services.dailyTasks.run());
  repeat(app, "meeting invitations", MINUTE, () => services.meetingInvites.run());
  repeat(app, "backups", 10 * MINUTE, () => services.backups.run());
  repeat(app, "unused files", 60 * MINUTE, async () => {
    await services.versions.cleanUp();
    await services.vaultFiles.cleanUp();
    await services.projectTemplates.cleanUp();
    await services.chatFiles.cleanUp();
    await services.attachments.cleanUp();
  });
  repeat(app, "notifications", MINUTE, async () => {
    await services.reminders.run();
    await services.notificationMail.run();
    await services.push.cleanUp();
    await services.webhookDelivery.cleanUp();
  });
  repeat(app, "push messages", 3 * SECOND, () => services.push.run());
  repeat(app, "repositories", 3 * SECOND, () => services.repoSync.run());
  repeat(app, "webhooks", 3 * SECOND, () => services.webhookDelivery.run());
}
