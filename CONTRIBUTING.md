# Contributing

## Git workflow

`main` is protected and always releasable. All work goes through a pull request.

### 1. Issues are optional

Use a GitHub issue when work needs discussion first or for bug reports. A planned change can go straight to a pull request.

### 2. Create a branch

```
<type>/<short-description>
```

Examples: `feat/task-deadlines`, `fix/board-drag-flicker`, `chore/eslint-setup`

### 3. Commit with Conventional Commits

```
<type>(<scope>): <what changed, lower case, imperative>
```

| Type       | When                                 |
| ---------- | ------------------------------------ |
| `feat`     | new feature for users                |
| `fix`      | bug fix                              |
| `refactor` | code change without behaviour change |
| `perf`     | faster                               |
| `test`     | tests only                           |
| `docs`     | documentation only                   |
| `style`    | formatting only                      |
| `build`    | Docker, dependencies, build tooling  |
| `ci`       | GitHub Actions                       |
| `chore`    | everything else                      |

Scopes: `api`, `web`, `ui`, `db`, `shared`, `tasks`, `notes`, `canvas`, `auth`…

Examples:

- `feat(tasks): add due date to task detail`
- `fix(board): keep card position after drag`
- `feat(api)!: rename /projects to /workspaces/:id/projects` (`!` = breaking change)

### 4. Open a pull request

- **Small**: one change per PR, aim for under ~400 changed lines.
- Title follows the commit format above (checked by CI).
- If there is an issue, link it: `Closes #12`.
- Fill in the PR template; add screenshots for UI changes.
- Review your own diff before asking for a review.

### 5. Merge

- CI must be green.
- **Squash merge.** The PR title becomes the one commit on `main`, so the history reads like a changelog.
- Delete the branch after merging.

### 6. Release

release-please keeps a "Release PR" open that collects all merged changes:

- `feat` → minor version bump, `fix` → patch, `!` → major (minor while on `0.x`)
- Merging the Release PR creates the tag, the GitHub Release with changelog, and the Docker images.

## Before you push

```
pnpm lint
pnpm typecheck
pnpm test
```

See [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and syntax rules.
