import { cardsOf, type DealInput, type Poker, type SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { PokerRepository } from "./poker.repository.js";

export type PokerProblem = "not-found" | "wrong-card" | "too-late";

export interface PokerService {
  // Says that they are at the table, and gives how it stands.
  sit: (actor: SessionUser, key: string, now?: Date) => Promise<Poker | PokerProblem>;
  play: (actor: SessionUser, key: string, card: string | null) => Promise<Poker | PokerProblem>;
  reveal: (actor: SessionUser, key: string) => Promise<Poker | PokerProblem>;
  deal: (actor: SessionUser, key: string, input: DealInput) => Promise<Poker | PokerProblem>;
}

// A few missed rounds of asking still count as being there.
const AWAY_AFTER = 12_000;

export function createPokerService(
  projects: Pick<ProjectsRepository, "findVisible">,
  access: Pick<TaskAccessRepository, "byId">,
  poker: PokerRepository,
): PokerService {
  async function enter(actor: SessionUser, key: string, now = new Date()) {
    const project = await projects.findVisible(actor.id, key.toUpperCase());
    if (!project) {
      return undefined;
    }
    await poker.sit(project.id, actor.id, now);
    return { projectId: project.id, now };
  }

  async function look(actor: SessionUser, projectId: string, now: Date): Promise<Poker> {
    const since = new Date(now.getTime() - AWAY_AFTER);
    const { seats, ...table } = await poker.find(projectId, since);
    const shown = seats.map(({ person, card }) => {
      const voted = card !== null;
      if (table.revealed || person.id === actor.id) {
        return { person, voted, card };
      }
      return { person, voted, card: null };
    });
    return { ...table, seats: shown };
  }

  return {
    sit: async (actor, key, at) => {
      const room = await enter(actor, key, at);
      if (!room) {
        return "not-found";
      }
      return look(actor, room.projectId, room.now);
    },
    play: async (actor, key, card) => {
      const room = await enter(actor, key);
      if (!room) {
        return "not-found";
      }
      const { projectId, now } = room;
      const { deck } = await poker.find(projectId, now);
      if (card !== null && !cardsOf(deck).includes(card)) {
        return "wrong-card";
      }
      if (!(await poker.play(projectId, actor.id, card))) {
        return "too-late";
      }
      return look(actor, projectId, now);
    },
    reveal: async (actor, key) => {
      const room = await enter(actor, key);
      if (!room) {
        return "not-found";
      }
      await poker.reveal(room.projectId);
      return look(actor, room.projectId, room.now);
    },
    deal: async (actor, key, input) => {
      const room = await enter(actor, key);
      if (!room) {
        return "not-found";
      }
      const task = input.taskId && (await access.byId(input.taskId));
      if (input.taskId && (!task || task.projectId !== room.projectId)) {
        return "not-found";
      }
      await poker.deal(room.projectId, input);
      return look(actor, room.projectId, room.now);
    },
  };
}
