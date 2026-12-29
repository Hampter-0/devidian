# Webhooks

A webhook tells a chat or a program what happens in Devidian. Add one in the settings of a project, or for all projects you can see under **Settings > Integrations** (owners and admins).

Slack, Discord and Microsoft Teams get a message with a link. Anything else that reads that kind of message works too. Pick **Another program** to get the event itself.

## What a program gets

A `POST` with JSON:

```json
{
  "event": "task.completed",
  "at": "2026-12-29T12:00:00.000Z",
  "actor": { "id": "…", "name": "Jane Doe" },
  "project": { "key": "DEV", "name": "Devidian" },
  "task": {
    "id": "…",
    "ref": "DEV-42",
    "url": "https://devidian.example.com/tasks/DEV-42",
    "title": "Feed the hampter",
    "description": "",
    "completed": true,
    "type": "task",
    "approval": "pending",
    "priority": "high",
    "estimate": 3,
    "startDate": null,
    "dueDate": "2027-01-02",
    "section": "Doing",
    "sprint": "Sprint 4",
    "labels": ["Bug"],
    "assignees": [{ "id": "…", "name": "John Doe" }]
  }
}
```

| Event                                                                             | Besides the fields above                                                |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `task.created`, `task.changed`, `task.completed`, `task.reopened`, `task.deleted` | `task`; for `task.changed` also `changes`, such as `["title", "dates"]` |
| `comment.added`                                                                   | `task` and `comment` with `id` and `text`                               |
| `sprint.started`, `sprint.completed`                                              | `sprint` with `id`, `name`, `goal`, `startDate`, `endDate` and `url`    |
| `decision.asked`, `decision.made`                                                 | `decision` with `id`, `question`, `outcome`, `reason` and `url`         |
| `test`                                                                            | nothing, and `project` is `null`                                        |

New fields can be added, so ignore the ones you don't know.

`task.created` and `task.changed` wait 15 seconds, and what the same person changes in that time comes along in one message. Something else happening to the task, such as a comment, ends the wait. Importing tasks and starting a project from a template send nothing.

## Checking that it is real

Messages are signed like [Standard Webhooks](https://www.standardwebhooks.com) describes, and its libraries can check them with the secret you get when you add the webhook. Without one:

1. Join `webhook-id`, `webhook-timestamp` and the body with dots: `id.timestamp.body`.
2. Take the HMAC-SHA256 of that. The key is the secret without `whsec_`, decoded from base64.
3. Compare it, in base64, with `webhook-signature` without `v1,`.

Refuse old timestamps, and use `webhook-id` to skip a message you already had.

## When it doesn't arrive

Answer with a status in the 200s within 10 seconds. Otherwise it is sent again after 1, 5 and 30 minutes, and after 2, 6 and 16 hours. Redirects aren't followed. Answering `410` turns the webhook off. The log of a webhook shows how the last ones went.

## Your own network

Every member can add a webhook, so the server doesn't send to addresses inside its own network. Name the hosts that are fine in `ALLOWED_PRIVATE_HOSTS`.
