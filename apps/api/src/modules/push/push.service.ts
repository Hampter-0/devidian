import type {
  AddPushDeviceInput,
  FirebaseApp,
  PushMessage,
  PushPage,
  SessionUser,
} from "@devidian/shared";
import type { NotificationRow } from "../inbox/inbox-rows.js";
import { clockIn } from "../notifications/clock.js";
import type { WriteNotifications } from "../notifications/notification-content.js";
import type { NotificationPeople, NotifiedPerson } from "../notifications/notification-people.js";
import type { Outbox } from "../notifications/outbox.repository.js";
import { isQuiet } from "../notifications/quiet.js";
import { describeDevice } from "../sessions/device-label.js";
import { pushMessages } from "./push-messages.js";
import type { SendPush } from "./push-sender.js";
import type { PushDeviceRow, PushRepository } from "./push.repository.js";

export interface PushService {
  // The devices of someone, with the session they ask it from.
  page: (actor: SessionUser, sessionId: string) => Promise<PushPage>;
  add: (actor: SessionUser, sessionId: string, device: AddPushDeviceInput) => Promise<void>;
  remove: (sessionId: string) => Promise<void>;
  // Sends one to the device they are on. False when it doesn't arrive.
  test: (actor: SessionUser, sessionId: string) => Promise<boolean>;
  // Sends everyone what is waiting for them.
  run: (now?: Date) => Promise<void>;
  cleanUp: (now?: Date) => Promise<void>;
}

interface PushParts {
  repository: PushRepository;
  outbox: Outbox;
  people: Pick<NotificationPeople, "of">;
  write: WriteNotifications;
  send: SendPush;
  publicKey: string;
  firebase: FirebaseApp | null;
  appUrl: string;
  workspaceName: () => Promise<string>;
  onError: (error: unknown) => void;
}

// They saw it in the app already, or turned it off by then.
function isStillWanted({ item }: NotificationRow, { settings }: NotifiedPerson) {
  if (item.readAt !== null || item.archivedAt !== null) {
    return false;
  }
  return item.kind === "reminder" || settings.channels[item.kind].push;
}

export function createPushService(parts: PushParts): PushService {
  const { repository, outbox, people, write, publicKey, firebase, appUrl } = parts;

  // Tells whether it arrived.
  async function deliver(device: PushDeviceRow, message: PushMessage) {
    try {
      if ((await parts.send(device.device, message)) === "sent") {
        return true;
      }
      await repository.remove(device.id);
    } catch (error) {
      parts.onError(error);
    }
    return false;
  }

  async function handle(person: NotifiedPerson, now: Date) {
    const clock = clockIn(person.timezone, now);
    if (isQuiet(person.settings.quiet, clock)) {
      return;
    }
    const rows = await outbox.claim(person.id, now);
    const wanted = rows.filter((row) => isStillWanted(row, person));
    const written = await write(person.id, wanted, clock.day);
    const workspace = await parts.workspaceName();
    const messages = pushMessages(written, { appUrl, workspace });
    const devices = await repository.devices(person.id);
    let reached = messages.length === 0;
    for (const message of messages) {
      const arrived = await Promise.all(devices.map((device) => deliver(device, message)));
      reached ||= arrived.includes(true);
    }
    // Not again once anything arrived, as that would sound twice there.
    if (!reached && (await repository.devices(person.id)).length > 0) {
      return;
    }
    await outbox.sent(rows.map(({ item }) => item.id));
  }

  return {
    page: async (actor, sessionId) => {
      const devices = await repository.devices(actor.id);
      return {
        publicKey,
        firebase,
        devices: devices.map((device) => {
          const { label, mobile } = describeDevice(device.userAgent);
          return { id: device.id, device: label, mobile, current: device.sessionId === sessionId };
        }),
      };
    },
    add: (actor, sessionId, device) => repository.save(actor.id, sessionId, device),
    remove: (sessionId) => repository.removeOfSession(sessionId),
    test: async (actor, sessionId) => {
      const devices = await repository.devices(actor.id);
      const here = devices.find((device) => device.sessionId === sessionId);
      if (!here) {
        return false;
      }
      return deliver(here, {
        title: "Notifications work",
        body: "This is how you hear about updates on this device.",
        path: "/settings/notifications",
        tag: "test",
      });
    },
    run: async (now = new Date()) => {
      for (const person of await people.of(await outbox.waiting(now))) {
        try {
          await handle(person, now);
        } catch (error) {
          parts.onError(error);
        }
      }
    },
    cleanUp: (now = new Date()) => outbox.cleanUp(now),
  };
}
