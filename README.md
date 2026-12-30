<p align="center">
  <img src="brand/logo.svg" width="96" alt="Devidian logo">
</p>

<h1 align="center">Devidian</h1>

<p align="center">Plan, document and design together. Self-hosted.</p>

---

Devidian is a self-hosted workspace for development teams. Tasks and sprints, notes with `[[links]]` and a graph, and diagrams next to your docs, all in one place and stored in your own PostgreSQL database.

> **Status:** early development. Nothing to install yet.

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

## Running with Docker

Devidian ships as one image: the API also serves the web app. Published images come with the first release; until then, build it from source:

```sh
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env
docker compose -f docker-compose.prod.yml up -d --build   # http://localhost:3000
```

[docs/DEPLOY.md](docs/DEPLOY.md) explains step by step how to put it on a server with a domain and HTTPS.

Set `APP_URL` in `.env` to the address people use to reach Devidian (for example `https://devidian.example.com`), and `DEVIDIAN_PORT` to use another port. Behind a reverse proxy, let it pass on WebSockets for `/api/live`: that is how changes by others show up at once.

On first start Devidian prints a one-time setup code in its logs (`docker compose -f docker-compose.prod.yml logs devidian`). Open `/setup`, enter the code, and create the workspace and the owner account. Set `SETUP_TOKEN` in `.env` to choose the code yourself. Once setup is done, the wizard is closed for good.

To send emails such as password resets, notifications and reminders, add your mail server to `.env`:

```sh
SMTP_HOST=mail.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASSWORD=your-password
MAIL_FROM="Devidian <noreply@example.com>"
```

Port 465 uses TLS from the start; other ports upgrade with STARTTLS when the server supports it. Set `SMTP_SECURE=true` or `false` to override. Without `SMTP_HOST`, Devidian runs fine but can't send email.

Devidian can be installed as an app from the browser, and sends push notifications to phones and computers. There is nothing to set up, but `APP_URL` has to start with `https://` and the server needs to reach the push services of the browsers. Everyone turns push on for their own device under **Settings > Notifications**; on an iPhone or iPad, add Devidian to the home screen first.

[Webhooks](docs/WEBHOOKS.md) tell Slack, Discord, Microsoft Teams or your own program what happens.

AI assistants can [work with your tasks and notes](docs/API.md) over MCP, and scripts over the API, with a token from **Settings > Integrations**. Without a token nothing is shared with anyone.

Projects can [show branches, pull requests and checks](docs/REPOSITORIES.md) from GitHub and GitLab, and move tasks along with them.

There is also an [Android app](apps/mobile/README.md) that works with any server. For push notifications in it, the server needs a free Firebase project.

Attachments can be up to 100 MB each; set `MAX_UPLOAD_MB` in `.env` to change that. A reverse proxy in front of Devidian has a limit of its own (`client_max_body_size` in nginx) that needs to allow it too. Files are kept in the `devidian-data` volume, and backups in `devidian-backups`.

To let people sign in with GitHub, create an OAuth App at <https://github.com/settings/developers> with the callback URL `<APP_URL>/api/auth/callback/github`, then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`. GitHub sign-in only works for people who already have an account: their verified GitHub email must match, or they link GitHub under Settings.

People join when an admin invites or adds them. To let them create an account themselves, turn that on under **Settings > Members**, for everyone or only for the email domains you name. They get an email to confirm their address, so this needs a working `SMTP_HOST`.

Everyone can add passkeys under **Settings > Account** to sign in with a fingerprint, face, PIN or security key. Passkeys belong to the domain in `APP_URL`: after moving Devidian to another domain, people sign in with their password once and add new ones. Browsers only offer passkeys over `https://`, or on `localhost`.

To make everyone use two-step verification, turn that on under **Settings > Members**. People who sign in with a password then set up an authenticator app or email codes before they can go on. Accounts that only sign in with GitHub are left alone, as GitHub has its own.

### Your own name, colours and domain

Under **Settings > Workspace** an admin sets the name, logo, icon and accent colour. They show in the app, on the sign-in page, in the browser tab, in emails and in the app people install on their phone or computer. Phones and computers may keep the old name and icon until someone installs it again.

The name people see as the sender of emails is the one in `MAIL_FROM`, such as `"Hampter Inc <noreply@example.com>"`.

To use your own domain, point it at the server, let your reverse proxy ask for its certificate, set `APP_URL` to the new address and restart Devidian. Links in emails, invites and calendars use that address from then on. If you use them, also change the callback URL of GitHub sign-in and the webhooks of connected repositories.

### Backups

Every night at 03:00 Devidian makes a backup of the database and all files, and keeps the last 14. Files that didn't change are shared between backups, so they don't take extra room. Set `BACKUP_TIME` and `BACKUPS_KEPT` in `.env` to change that; `BACKUPS_KEPT=0` turns it off. **Settings > Workspace** shows when the last one was made.

A backup holds everything, also private projects and notes, so the app has no button to download one. Copy them to another computer or disk yourself, as a backup on a server that breaks is gone too:

```sh
docker compose -f docker-compose.prod.yml cp devidian:/app/backups ./backups
```

Run that every day from cron, for example, and sync the folder to somewhere else. Keep a copy of `.env` as well.

To put one back, stop Devidian, list the backups and pick one:

```sh
docker compose -f docker-compose.prod.yml stop devidian
docker compose -f docker-compose.prod.yml run --rm devidian node restore.js
docker compose -f docker-compose.prod.yml run --rm devidian node restore.js devidian-2026-12-25T03-00-00Z
docker compose -f docker-compose.prod.yml start devidian
```

It first makes a backup of how things are now, so you can always go back.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style.

## License

[MIT](LICENSE)
