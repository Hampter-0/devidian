<p align="center">
  <img src="brand/logo.svg" width="96" alt="Devidian logo">
</p>

<h1 align="center">Devidian</h1>

<p align="center">Plan, document and design together. Self-hosted.</p>

---

Devidian is a self-hosted workspace for development teams. Everything is in one place, and stored on your own server.

- **Tasks:** boards, lists, a calendar and a timeline, with subtasks, dependencies, custom fields, templates and saved views.
- **Sprints:** planning, a sprint board, planning poker and reports.
- **Notes:** Markdown with `[[links]]`, a graph, templates, older versions and sharing, for yourself, a project, a team or everyone.
- **Canvas:** diagrams and drawings next to your notes, by hand or from code.
- **Together:** chat, decisions and polls, sticky notes, meetings, and changes by others as they happen.
- **Connected:** GitHub and GitLab, webhooks, AI assistants over MCP, and an API.
- **Everywhere:** in the browser, installed as an app, and as an Android app with push notifications.

> **Status:** Devidian is still on `0.x`. It works, but things can change between versions. [Back up](#backups) before you update.

## Contents

- [Installing](#installing): [on a server](#1-start-devidian), [domain and HTTPS](#2-the-domain-and-https), [first start](#3-the-first-start), [updating](#updating)
- [Settings](#settings): [email](#email), [signing in](#signing-in), [name, colours and domain](#your-own-name-colours-and-domain)
- [Backups](#backups)
- [Apps and push notifications](#apps-and-push-notifications)
- [GitHub and GitLab](#github-and-gitlab)
- [Webhooks](#webhooks)
- [AI assistants and scripts](#ai-assistants-and-scripts)
- [Development](#development)
- [Contributing](#contributing)

## Installing

You need a Linux server with [Docker](https://docs.docker.com/engine/install/) and a domain. Devidian is one image, which also serves the web app, next to a PostgreSQL database.

### 1. Start Devidian

Every Devidian gets a folder of its own with two files:

```sh
sudo mkdir -p /srv/devidian && sudo chown "$USER" /srv/devidian && cd /srv/devidian
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/docker-compose.prod.yml
cat > .env <<EOF
COMPOSE_FILE=docker-compose.prod.yml
COMPOSE_PROJECT_NAME=devidian
DEVIDIAN_IMAGE=ghcr.io/hampter-0/devidian:latest
DEVIDIAN_BIND=127.0.0.1
DEVIDIAN_PORT=3000
APP_URL=https://app.example.com
POSTGRES_PASSWORD=$(openssl rand -hex 16)
AUTH_SECRET=$(openssl rand -base64 32)
EOF
chmod 600 .env
docker compose pull && docker compose up -d
```

`DEVIDIAN_IMAGE` says which version runs:

| Tag      | What you get                                  |
| -------- | --------------------------------------------- |
| `latest` | The newest release                            |
| `1.2`    | The newest release of 1.2                     |
| `1.2.3`  | Exactly that release                          |
| `main`   | Every change right away, to try things out on |

For a second Devidian, use another folder, `COMPOSE_PROJECT_NAME`, `DEVIDIAN_PORT` and `APP_URL`. Each one has its own database, files and secrets.

### 2. The domain and HTTPS

Point the domain at the server with an `A` record (and `AAAA` for IPv6), and let ports 80 and 443 through the firewall. [`deploy/`](deploy) has a setup with [Caddy](https://caddyserver.com):

```sh
sudo mkdir -p /srv/proxy/certs && sudo chown -R "$USER" /srv/proxy && cd /srv/proxy
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/deploy/docker-compose.yml
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/deploy/Caddyfile
```

Put your own domains in `Caddyfile`, remove the block you don't need, and run `docker compose up -d`. After a later change: `docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile`.

#### With nginx

Devidian needs WebSockets for `/api/live`, which is how changes by others show up at once, and room for uploads as big as `MAX_UPLOAD_MB`. The same goes for any other reverse proxy.

```nginx
server {
    listen 80;
    server_name app.example.com;
    client_max_body_size 100m;
    gzip on;
    gzip_proxied any;
    gzip_types application/json application/javascript text/javascript text/css image/svg+xml;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 1h;
    }
}
```

Then `sudo certbot --nginx -d app.example.com` adds HTTPS.

#### Behind Cloudflare

With the orange cloud on, visitors reach Cloudflare and Cloudflare reaches your server:

1. In Cloudflare, go to **SSL/TLS > Origin Server**, create a certificate and save it as `certs/origin.pem` and `certs/origin.key` in `/srv/proxy`. Run `chmod 600 certs/origin.key`.
2. Set **SSL/TLS > Overview** to **Full (strict)**.
3. Use the second block of the `Caddyfile`. With nginx, point `ssl_certificate` and `ssl_certificate_key` at those files, and let the [real IP module](https://nginx.org/en/docs/http/ngx_http_realip_module.html) read `CF-Connecting-IP`.
4. Let only [the addresses of Cloudflare](https://www.cloudflare.com/ips/) reach ports 80 and 443. Otherwise someone can go around it and pretend to have another IP address.

Cloudflare has a limit of its own for uploads, 100 MB on the free plan.

### 3. The first start

Open your domain and follow the setup, which makes the workspace and the owner account. It asks for the one-time code in `docker compose logs devidian`. Once setup is done, it is closed for good.

### Updating

**Settings > Updates** shows admins the installed and the newest version, what is new, and this command:

```sh
cd /srv/devidian && docker compose pull && docker compose up -d --wait
```

The database is brought up to date at the start. Going back to an older version needs [a backup](#backups) from before the update.

## Settings

These go in `.env`, next to the compose file. Run `docker compose up -d` after a change.

| Setting                                               | What it does                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `APP_URL`                                             | The address people use, such as `https://app.example.com`                                  |
| `AUTH_SECRET`                                         | Signs sessions and encrypts tokens, at least 32 characters. Changing it signs everyone out |
| `POSTGRES_PASSWORD`                                   | Password of the database. Only used when the database is made                              |
| `DEVIDIAN_IMAGE`                                      | [Which version runs](#1-start-devidian)                                                    |
| `DEVIDIAN_BIND`, `DEVIDIAN_PORT`                      | Where it listens, by default port 3000 on every address                                    |
| `SETUP_TOKEN`                                         | A code for the first setup that you choose yourself                                        |
| `SMTP_…`, `MAIL_FROM`                                 | [Email](#email)                                                                            |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`            | [Signing in with GitHub](#signing-in)                                                      |
| `FIREBASE_ANDROID_CONFIG`, `FIREBASE_SERVICE_ACCOUNT` | [Push in the Android app](#push-in-the-android-app)                                        |
| `MAX_UPLOAD_MB`                                       | Largest attachment, 100 MB by default. Your reverse proxy has to allow it too              |
| `BACKUP_TIME`, `BACKUPS_KEPT`                         | [Backups](#backups), by default `03:00` and 14                                             |
| `ALLOWED_PRIVATE_HOSTS`                               | Hosts in your own network that webhooks and GitLab may reach, with a comma in between      |
| `LOG_LEVEL`                                           | How much it logs, `info` by default                                                        |

Files are kept in the `devidian-data` volume, and backups in `devidian-backups`.

### Email

Password resets, invites, notifications and reminders need a mail server:

```sh
SMTP_HOST=mail.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASSWORD=your-password
MAIL_FROM="Devidian <noreply@example.com>"
```

Port 465 uses TLS from the start; other ports upgrade with STARTTLS when the server supports it. Set `SMTP_SECURE=true` or `false` to override. Without `SMTP_HOST`, Devidian runs fine but can't send email.

### Signing in

People join when an admin invites or adds them. An invite link can be for one person or for more, up to the number you choose. To let them create an account themselves, turn that on under **Settings > Members**, for everyone or only for the email domains you name. They get an email to confirm their address, so this needs a working `SMTP_HOST`.

In a chat, `@everyone` tells all who can read along at once, except who muted that chat.

Everyone can delete their own messages in a chat and comments on a task. The owner and admins can delete those of others too, in the chats and on the tasks they can see.

- **Passkeys:** everyone can add them under **Settings > Account** to sign in with a fingerprint, face, PIN or security key. They belong to the domain in `APP_URL`: after moving to another domain, people sign in with their password once and add new ones. Browsers only offer passkeys over `https://`, or on `localhost`.
- **Two-step verification:** to make everyone use it, turn that on under **Settings > Members**. People who sign in with a password then set up an authenticator app or email codes before they can go on. Accounts that only sign in with GitHub are left alone, as GitHub has its own.
- **GitHub:** create an OAuth App at <https://github.com/settings/developers> with the callback URL `<APP_URL>/api/auth/callback/github`, then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. This only works for people who already have an account: their verified GitHub email must match, or they link GitHub under Settings.

### Your own name, colours and domain

Under **Settings > Workspace** an admin sets the name, logo, icon and accent colour. They show in the app, on the sign-in page, in the browser tab, in emails and in the app people install on their phone or computer. Mail apps can't show an SVG logo, so then emails have the icon. Phones and computers may keep the old name and icon until someone installs it again.

The name people see as the sender of emails is the one in `MAIL_FROM`, such as `"Hampter Inc <noreply@example.com>"`.

To use your own domain, point it at the server, let your reverse proxy ask for its certificate, set `APP_URL` to the new address and restart Devidian. Links in emails, invites and calendars use that address from then on. If you use them, also change the callback URL of GitHub sign-in and the webhooks of connected repositories.

## Backups

Every night at 03:00 Devidian makes a backup of the database and all files, and keeps the last 14. Files that didn't change are shared between backups, so they don't take extra room. Set `BACKUP_TIME` and `BACKUPS_KEPT` in `.env` to change that; `BACKUPS_KEPT=0` turns it off. **Settings > Workspace** shows when the last one was made.

A backup holds everything, also private projects and notes, so the app has no button to download one. Copy them to another computer or disk yourself, as a backup on a server that breaks is gone too:

```sh
docker compose cp devidian:/app/backups ./backups
```

Run that every day from cron, for example, and sync the folder to somewhere else. Keep a copy of `.env` as well.

To put one back, stop Devidian, list the backups and pick one:

```sh
docker compose stop devidian
docker compose run --rm devidian node restore.js
docker compose run --rm devidian node restore.js devidian-2026-12-25T03-00-00Z
docker compose start devidian
```

It first makes a backup of how things are now, so you can always go back.

## Apps and push notifications

Devidian can be installed as an app from the browser, and sends push notifications to phones and computers. There is nothing to set up, but `APP_URL` has to start with `https://` and the server needs to reach the push services of the browsers. Everyone turns push on for their own device under **Settings > Notifications**; on an iPhone or iPad, add Devidian to the home screen first.

### The Android app

Download `devidian.apk` from the [newest release](https://github.com/Hampter-0/devidian/releases/latest). It works on Android 10 and newer, and with every server: the first time it opens, it asks for the address, which has to be the same as `APP_URL`. Plain `http://` only works when you type it, or for addresses inside your own network.

Install a newer APK over the old one to update the app. Most changes come from your server, so that isn't needed often.

### Push in the Android app

Google only delivers messages for a Firebase project, so every server needs one. It is free.

1. Create a project at <https://console.firebase.google.com>. You can leave Analytics off.
2. Add an Android app to it with the package name `nl.devidian.app`, and download `google-services.json`.
3. Under **Project settings > Service accounts**, generate a new private key. That downloads another JSON file.
4. Put both in the `.env` of the server, in base64, and start it again:

```sh
echo "FIREBASE_ANDROID_CONFIG=$(base64 -w0 google-services.json)" >> .env
echo "FIREBASE_SERVICE_ACCOUNT=$(base64 -w0 service-account.json)" >> .env
```

The app gets what it needs from the server, so it doesn't have to be built again. Never commit the service account or share it: whoever has it can send notifications to your users.

After that, everyone turns push on in the app under **Settings > Notifications**. The text of a notification goes through Google, which can read it. In browsers it is encrypted.

## GitHub and GitLab

Connect a repository to a project and its branches, pull requests, commits and checks show up under **Code**. A branch or pull request that names a task, such as `dev-42-login`, also shows up on that task. Everyone in the project sees this, also without an account on GitHub or GitLab. Guests outside the project who can open a public or shared task don't.

### GitHub

An owner or admin connects GitHub once, under **Settings > Integrations**. GitHub makes an app that belongs to your own account or organisation, and asks which repositories it can see. Nothing goes through a server of someone else.

After that, owners and admins connect a repository in the settings of a project. Members can't, because the app may see private repositories that aren't meant for them.

The app itself only reads. It can also write to code and pull requests, so that people can do that with [their own account](#reviewing-merging-and-creating-branches).

### GitLab

Any member of a project can connect a repository on gitlab.com or your own GitLab, with a [project access token](https://docs.gitlab.com/user/project/settings/project_access_tokens/):

- the role Developer and the scope `read_api` are enough to show everything;
- with the role Maintainer and the scope `api`, Devidian adds a webhook so changes show up right away.

A GitLab inside your own network has to be named in `ALLOWED_PRIVATE_HOSTS`, as the server doesn't send to private addresses otherwise.

### Reviewing, merging and creating branches

Open a pull request under **Code** to read its description, comments, checks and changes, review it line by line and merge it. **Create branch** on a task makes a branch named after it.

Everyone does this with their own account, so GitHub or GitLab decides what each person may see and do, and shows their name with it. Without an account you only see the title and state of a pull request.

- **GitHub:** the button takes you to GitHub to say yes, and back. The app has to be installed on the repository.
- **GitLab:** make a [personal access token](https://docs.gitlab.com/user/profile/personal_access_tokens/) with the scope `api`. It is sent to the GitLab of that repository only.

Comments on lines stay on your device until you send the review. GitLab has no way to ask for changes from outside; leave a comment there instead. You can disconnect your accounts under **Settings > Account**.

### Moving tasks along

**Move tasks along**, in the menu of a repository, picks the section a task goes to when there is a branch for it, when a pull request opens and when it is merged. A task is completed when its last open pull request is merged.

- Draft pull requests count as opened once they are ready for review.
- Pull requests from forks don't move tasks, as anyone can open one.
- What was there before you connected the repository doesn't move anything.

### How fast changes show up

GitHub and GitLab tell Devidian about changes when `APP_URL` starts with `https://` and they can reach it. Otherwise Devidian looks every two minutes.

### Secrets

Tokens and the key of the app are encrypted in the database with a key made from `AUTH_SECRET`. When you change `AUTH_SECRET`, or put a backup back on a server with another one, connect GitHub and GitLab again.

## Webhooks

A webhook tells a chat or a program what happens in Devidian. Add one in the settings of a project, or for all projects you can see under **Settings > Integrations** (owners and admins).

Slack, Discord and Microsoft Teams get a message with a link. Anything else that reads that kind of message works too. Pick **Another program** to get the event itself.

### What a program gets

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

### Checking that it is real

Messages are signed like [Standard Webhooks](https://www.standardwebhooks.com) describes, and its libraries can check them with the secret you get when you add the webhook. Without one:

1. Join `webhook-id`, `webhook-timestamp` and the body with dots: `id.timestamp.body`.
2. Take the HMAC-SHA256 of that. The key is the secret without `whsec_`, decoded from base64.
3. Compare it, in base64, with `webhook-signature` without `v1,`.

Refuse old timestamps, and use `webhook-id` to skip a message you already had.

### When it doesn't arrive

Answer with a status in the 200s within 10 seconds. Otherwise it is sent again after 1, 5 and 30 minutes, and after 2, 6 and 16 hours. Redirects aren't followed. Answering `410` turns the webhook off. The log of a webhook shows how the last ones went.

### Your own network

Every member can add a webhook, so the server doesn't send to addresses inside its own network. Name the hosts that are fine in `ALLOWED_PRIVATE_HOSTS`.

## AI assistants and scripts

With an API token, an AI assistant or your own script works with Devidian as you. Make one under **Settings > Integrations**. It is shown once, and you can delete it there whenever you want.

A token sees and changes what you can see and change, never more:

- It reaches projects, tasks, notes, views and decisions, and can look up members and teams.
- It never reaches your account, chats, inbox or other tokens, nor members, invites, backups, webhooks and settings of the workspace. It can't change who has access to a project or note.
- A token that only reads can't change anything.
- When your workspace requires two-step verification, your tokens wait until you have set it up.

Whoever has your token can do all of this, so keep it to yourself. It keeps working when you change your password; delete it when you don't trust it anymore.

### AI assistants (MCP)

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

| Tool                                      | What it does                                                         |
| ----------------------------------------- | -------------------------------------------------------------------- |
| `list_projects`, `get_project`            | Projects, and the sections, sprints, labels, fields and people there |
| `list_tasks`, `my_tasks`, `get_task`      | Tasks, with filters, comments and subtasks                           |
| `create_task`, `update_task`              | Make, change, complete and reopen tasks                              |
| `set_task_field`, `comment_on_task`       | Custom fields and comments                                           |
| `list_vaults`, `list_notes`, `get_note`   | Notes                                                                |
| `create_note`, `update_note`              | Make, rename and change notes                                        |
| `draw_diagram`                            | Draw a diagram on the canvas of a note, or change one                |
| `list_sticky_boards`, `get_sticky_board`  | Boards with sticky notes, by section                                 |
| `create_sticky_board`, `add_sticky_notes` | Make a board, and put notes on it                                    |
| `update_sticky_note`                      | Change the text or colour of a note, or move it                      |
| `make_tasks_from_stickies`                | Make tasks from sticky notes                                         |
| `search`                                  | Tasks, notes and files by their words                                |

While an assistant works, everyone who has the project, note or board open sees its logo at the top, and its pointer on the task, drawing or sticky note it is busy with. What it changes shows up right away. Click its logo to go along with it, from task to note to board, until you click somewhere yourself. When your own assistant draws on a note you have open, the note shows its canvas by itself.

There is no tool that deletes something. Notes keep their older versions, so a change to one can be undone from its history.

What an assistant reads goes to the company that runs it. Tasks and notes can also hold text from someone else that tries to give the assistant orders; use a token that only reads when it doesn't have to change anything.

### Scripts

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

## Development

Requirements: Node.js 24, pnpm (`corepack enable`), Docker.

```sh
pnpm install
cp .env.example .env
docker compose up -d        # Postgres + Mailpit (http://localhost:8025)
pnpm --filter @devidian/api dev   # http://localhost:3000
pnpm --filter @devidian/web dev   # http://localhost:5173, proxies /api to the API
```

The API runs pending database migrations when it starts. After changing a table in `packages/db/src/schema`, generate a migration and commit it:

```sh
pnpm db:generate --name add-due-dates
```

Checks:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### The image from source

```sh
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env
docker compose -f docker-compose.prod.yml up -d --build   # http://localhost:3000
```

Use a separate clone for this, as development has an `.env` of its own. Other commands for it need `-f docker-compose.prod.yml` too.

### Building the Android app

The app in `apps/mobile` shows the web app of your server, and adds what a browser can't do: push notifications through Firebase, saving files, and the back button of the phone. It is built with [Capacitor](https://capacitorjs.com).

You need the Android SDK (it comes with Android Studio) and JDK 21.

```sh
pnpm --filter @devidian/mobile sync
cd apps/mobile/android
./gradlew assembleDebug
```

The app is then in `app/build/outputs/apk/debug`. Install it with `adb install`, or open `apps/mobile/android` in Android Studio and press Run.

Without Android Studio you can also take the APK from the **Android** workflow on GitHub, or from a release.

### Signing releases

A release gets an APK when the repository has these secrets. Android only updates an app that is signed with the same key, so keep a copy of the keystore somewhere safe.

```sh
keytool -genkeypair -keystore devidian.jks -alias devidian -keyalg RSA -keysize 4096 -validity 10000
```

- `ANDROID_KEYSTORE_BASE64`: the output of `base64 -w0 devidian.jks`
- `ANDROID_KEYSTORE_PASSWORD`: the password you chose

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style. Logos and colours are in [brand/](brand/README.md).

## License

[MIT](LICENSE)
