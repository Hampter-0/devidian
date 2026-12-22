import type { FastifyInstance } from "fastify";
import type { DailyTasksService } from "./daily-tasks.service.js";

const EVERY = 10 * 60 * 1000;

// Looks every ten minutes, as mornings start at a different time in every time zone.
export function startDailyTasks(app: FastifyInstance, daily: DailyTasksService) {
  async function run() {
    try {
      await daily.run();
    } catch (error) {
      app.log.error(error, "could not make the daily task lists");
    }
  }
  setInterval(() => void run(), EVERY).unref();
  void run();
}
