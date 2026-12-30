# AI assistants and scripts

With an API token, an AI assistant or your own script works with Devidian as you. Make one under **Settings > Integrations**. It is shown once, and you can delete it there whenever you want.

A token sees and changes what you can see and change, never more:

- It reaches projects, tasks, notes, views and decisions, and can look up members and teams.
- It never reaches your account, chats, inbox or other tokens, nor members, invites, backups, webhooks and settings of the workspace. It can't change who has access to a project or note.
- A token that only reads can't change anything.
- When your workspace requires two-step verification, your tokens wait until you have set it up.

Whoever has your token can do all of this, so keep it to yourself. It keeps working when you change your password; delete it when you don't trust it anymore.

## AI assistants (MCP)

Devidian is an [MCP](https://modelcontextprotocol.io) server at `<APP_URL>/api/mcp`, over Streamable HTTP. Many assistants keep the servers they use in a file like this:

```json
{
  "mcpServers": {
    "devidian": {
      "type": "http",
      "url": "https://devidian.example.com/api/mcp",
      "headers": { "Authorization": "Bearer dvd_…" }
    }
  }
}
```

The names in that file differ a little per assistant. Assistants that can only sign in through OAuth, such as most that run on a website, can't connect yet.

| Tool                                    | What it does                                                         |
| --------------------------------------- | -------------------------------------------------------------------- |
| `list_projects`, `get_project`          | Projects, and the sections, sprints, labels, fields and people there |
| `list_tasks`, `my_tasks`, `get_task`    | Tasks, with filters, comments and subtasks                           |
| `create_task`, `update_task`            | Make, change, complete and reopen tasks                              |
| `set_task_field`, `comment_on_task`     | Custom fields and comments                                           |
| `list_vaults`, `list_notes`, `get_note` | Notes                                                                |
| `create_note`, `update_note`            | Make, rename and change notes                                        |
| `search`                                | Tasks, notes and files by their words                                |

There is no tool that deletes something. Notes keep their older versions, so a change to one can be undone from its history.

What an assistant reads goes to the company that runs it. Tasks and notes can also hold text from someone else that tries to give the assistant orders; use a token that only reads when it doesn't have to change anything.

## Scripts

Send the token along with a request to the API the app itself uses:

```sh
curl https://devidian.example.com/api/projects/DEV/tasks \
  -H "Authorization: Bearer dvd_…" \
  -H "Content-Type: application/json" \
  -d '{ "title": "Feed the hampter" }'
```

| Request                                     | What it does                                                |
| ------------------------------------------- | ----------------------------------------------------------- |
| `GET /api/projects`                         | Your projects                                               |
| `GET /api/projects/DEV/tasks`               | Tasks; add `?filter=incomplete` for the open ones           |
| `POST /api/projects/DEV/tasks`              | Makes a task                                                |
| `GET /api/projects/DEV/tasks/42`            | A task with its subtasks                                    |
| `PATCH /api/projects/DEV/tasks/42`          | Changes a task, for example `{ "completed": true }`         |
| `POST /api/tasks/<id>/comments`             | Adds a comment: `{ "text": "…" }`                           |
| `GET /api/my-tasks`                         | What you have to do                                         |
| `GET /api/search?q=hampter`                 | Finds tasks, notes and files                                |
| `GET /api/vault`, `/api/projects/DEV/vault` | The notes of a vault; add `/notes/<id>` for the text of one |

A problem comes back as `{ "message": "…" }` with a fitting status: `401` for a token that doesn't work, `403` for something it isn't allowed to do. The API can still change between versions.
