import {
  allows,
  type NewPoll,
  type Poll,
  type PollArgumentInput,
  type PollOutcomeInput,
  type SessionUser,
  type UpdatePollInput,
} from "@devidian/shared";
import type { Notify } from "../inbox/notifier.js";
import type { LiveRepository } from "../live/live.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { FindVault } from "../vault/vault-home.js";
import type { OpenPoll, PollAccess } from "./poll-access.js";
import type { PollsRepository } from "./polls.repository.js";

// Too late is also for something of the poll that is gone by now.
export type PollProblem = "not-found" | "not-allowed" | "too-late";

type Result = Promise<Poll | PollProblem>;

export interface PollActor {
  user: SessionUser;
  // The page that asks, which shows the answer itself.
  from?: string | undefined;
}

interface PollsParts {
  polls: PollsRepository;
  access: PollAccess;
  projects: Pick<ProjectsRepository, "findVisible">;
  live: Pick<LiveRepository, "note">;
  vaultOf: FindVault;
  notify: Notify;
  events: Pick<WebhookEvents, "decision">;
}

const KINDS = { asked: "asked", decided: "made" } as const;

function summaryOf({ id, question, options, outcome }: Omit<Poll, "mayEdit">) {
  const chosen = options.find((option) => option.id === outcome?.optionId);
  return {
    id,
    question,
    outcome: chosen?.text ?? null,
    reason: outcome?.reason ?? null,
  };
}

export function createPollsService(parts: PollsParts) {
  const { polls, access, projects, live, vaultOf, notify, events } = parts;

  async function show(actor: SessionUser, { home, mayEdit }: OpenPoll): Result {
    const found = await polls.find(home.id, actor.id);
    if (!found) {
      return "not-found";
    }
    return { ...found, mayEdit };
  }

  // Does it when this person may, tells the others and gives the poll as it is then.
  async function change(
    { user, from }: PollActor,
    id: string,
    may: (open: OpenPoll) => boolean,
    work: (open: OpenPoll) => Promise<boolean>,
  ): Result {
    const open = await access.open(user, id);
    if (!open) {
      return "not-found";
    }
    if (!may(open)) {
      return "not-allowed";
    }
    if (!(await work(open))) {
      return "too-late";
    }
    open.tell(from);
    return show(user, open);
  }

  const anyone = () => true;
  const isDecision = ({ home }: OpenPoll) => home.projectKey !== null;
  const editors = ({ mayEdit }: OpenPoll) => mayEdit;

  async function tellProject(actor: SessionUser, { home }: OpenPoll, text: "asked" | "decided") {
    if (!home.projectKey) {
      return;
    }
    const people = await access.peopleIn(actor, home.projectKey);
    await notify(
      people.map(({ id }) => id),
      { kind: "decision", pollId: home.id, actorId: actor.id, text },
    );
    const project = await projects.findVisible(actor.id, home.projectKey);
    const decision = await polls.find(home.id, actor.id);
    if (project && decision) {
      await events.decision(actor, `decision.${KINDS[text]}`, project.id, summaryOf(decision));
    }
  }

  return {
    get: async (actor: SessionUser, id: string): Result => {
      const open = await access.open(actor, id);
      if (!open) {
        return "not-found";
      }
      return show(actor, open);
    },
    // Undefined for a project they can't see.
    decisions: async (actor: SessionUser, key: string): Promise<Poll[] | undefined> => {
      const project = await projects.findVisible(actor.id, key);
      if (!project) {
        return undefined;
      }
      const found = await polls.ofProject(project.id, actor.id);
      return found.map((one) => ({ ...one, mayEdit: true }));
    },
    // The live update comes from the route.
    ask: async (actor: SessionUser, key: string, input: NewPoll): Result => {
      const project = await projects.findVisible(actor.id, key);
      if (!project) {
        return "not-found";
      }
      const id = await polls.create({ projectId: project.id }, input, actor.id);
      const open = await access.open(actor, id);
      if (!open) {
        return "not-found";
      }
      await tellProject(actor, open, "asked");
      return show(actor, open);
    },
    addToNote: async (actor: SessionUser, noteId: string, input: NewPoll): Result => {
      const note = await live.note(noteId);
      const room = note && (await vaultOf({ actor, place: { kind: "vault", id: note.vaultId } }));
      const level = note && room?.levelOf(note);
      if (!level) {
        return "not-found";
      }
      if (!allows(level, "editor")) {
        return "not-allowed";
      }
      const id = await polls.create({ noteId }, input, actor.id);
      const open = await access.open(actor, id);
      if (!open) {
        return "not-found";
      }
      return show(actor, open);
    },
    update: (actor: PollActor, id: string, changes: UpdatePollInput) =>
      change(actor, id, editors, async () => {
        await polls.update(id, changes);
        return true;
      }),
    remove: async ({ user, from }: PollActor, id: string): Promise<PollProblem | undefined> => {
      const open = await access.open(user, id);
      if (!open) {
        return "not-found";
      }
      // The one in a chat goes with its message.
      if (!open.mayEdit || open.home.roomId) {
        return "not-allowed";
      }
      await polls.remove(id);
      open.tell(from);
      return undefined;
    },
    vote: (actor: PollActor, id: string, optionIds: string[]) =>
      change(actor, id, anyone, () => polls.vote(id, actor.user.id, optionIds)),
    addOption: (actor: PollActor, id: string, text: string) =>
      change(
        actor,
        id,
        (open) => open.mayEdit || open.home.open,
        () => polls.addOption(id, text),
      ),
    renameOption: (actor: PollActor, id: string, optionId: string, text: string) =>
      change(actor, id, editors, () => polls.renameOption(id, optionId, text)),
    removeOption: (actor: PollActor, id: string, optionId: string) =>
      change(actor, id, editors, () => polls.removeOption(id, optionId)),
    addArgument: (actor: PollActor, id: string, optionId: string, input: PollArgumentInput) =>
      change(actor, id, isDecision, () => polls.addArgument(id, optionId, input, actor.user.id)),
    removeArgument: (actor: PollActor, id: string, argumentId: string) =>
      change(actor, id, isDecision, () => polls.removeArgument(id, argumentId, actor.user.id)),
    decide: (actor: PollActor, id: string, input: PollOutcomeInput) =>
      change(actor, id, isDecision, async (open) => {
        if (!(await polls.decide(id, input, actor.user.id))) {
          return false;
        }
        // Other words for the same choice are no news.
        if (open.home.outcomeId !== input.optionId) {
          await tellProject(actor.user, open, "decided");
        }
        return true;
      }),
    reopen: (actor: PollActor, id: string) =>
      change(actor, id, isDecision, async () => {
        await polls.reopen(id);
        return true;
      }),
  };
}

export type PollsService = ReturnType<typeof createPollsService>;
