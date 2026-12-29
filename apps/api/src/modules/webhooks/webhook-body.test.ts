import { expect, it } from "vitest";
import { bodyFor } from "./webhook-body.js";
import type { WebhookPayload } from "./webhook-payload.js";

const payload = (changes: object): WebhookPayload => ({
  event: "comment.added",
  at: "2026-12-29T12:00:00.000Z",
  actor: { id: "1", name: "Jane Doe" },
  project: { key: "DEV", name: "Devidian" },
  ...changes,
});
const task = {
  ref: "DEV-1",
  url: "https://example.com/tasks/DEV-1",
  title: "Feed <!channel> & [pet]",
};
const comment = { id: "2", text: "Look <@U1>\n@everyone *now*" };

it("writes a message that can't call people in the chat", () => {
  expect(bodyFor("slack", payload({ task, comment }))).toEqual({
    text: "Jane Doe commented on <https://example.com/tasks/DEV-1|DEV-1 Feed &lt;!channel&gt; &amp; [pet]> in Devidian\n> Look &lt;@U1&gt;\n> @everyone *now*",
    unfurl_links: false,
  });
  expect(bodyFor("discord", payload({ task, comment }))).toMatchObject({
    content:
      "Jane Doe commented on [DEV\\-1 Feed \\<!channel\\> & \\[pet\\]](https://example.com/tasks/DEV-1) in Devidian\n> Look \\<\\@U1\\>\n> \\@everyone \\*now\\*",
    allowed_mentions: { parse: [] },
  });
});

it("makes a card with a button", () => {
  expect(bodyFor("teams", payload({ task, comment }))).toMatchObject({
    type: "message",
    attachments: [
      {
        contentType: "application/vnd.microsoft.card.adaptive",
        content: {
          body: [
            {
              inlines: [
                { text: "Jane Doe commented on" },
                { text: ` DEV-1 ${task.title}` },
                { text: " in Devidian" },
              ],
            },
            { inlines: [{ text: comment.text }] },
          ],
          actions: [{ type: "Action.OpenUrl", url: task.url }],
        },
      },
    ],
  });
});

it("says what happened", () => {
  const said = (changes: object) => (bodyFor("slack", payload(changes)) as { text: string }).text;
  expect(said({ event: "task.changed", task, changes: ["title", "dates", "labels"] })).toContain(
    "changed the name, dates and labels of <",
  );
  expect(said({ event: "task.deleted", task })).toBe(
    "Jane Doe deleted DEV-1 Feed &lt;!channel&gt; &amp; [pet] in Devidian",
  );
  const sprint = { name: "Sprint 1", goal: "Ship it", url: "https://example.com/s" };
  expect(said({ event: "sprint.started", sprint })).toBe(
    "Jane Doe started <https://example.com/s|Sprint 1> in Devidian\n> Ship it",
  );
  const decision = { question: "Which cage?", outcome: "The big one", reason: null, url: "x:y" };
  expect(said({ event: "decision.made", decision })).toBe(
    "Jane Doe decided on <x:y|Which cage?> in Devidian\n> The big one",
  );
  expect(said({ event: "test", project: null })).toBe("Jane Doe tested this webhook. It works!");
  const long = said({ task, comment: { id: "2", text: "a".repeat(900) } });
  expect(long.endsWith(`${"a".repeat(500)}…`)).toBe(true);
});
