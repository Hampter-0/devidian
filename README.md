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

Checks:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style.

## License

[MIT](LICENSE)
