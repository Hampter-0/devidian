# Code style & structure

Goal: code that is easy to read for anyone, without clever tricks, while still being the right solution.

## Project structure

```
devidian/
├── apps/
│   ├── api/                    Fastify
│   │   └── src/
│   │       ├── modules/        one folder per domain
│   │       │   └── tasks/
│   │       │       ├── tasks.routes.ts      HTTP only: parse input, call service, return output
│   │       │       ├── tasks.service.ts     business rules
│   │       │       ├── tasks.repository.ts  database queries (Drizzle)
│   │       │       └── tasks.test.ts
│   │       ├── plugins/        db, auth, websocket, jobs
│   │       ├── lib/            small generic helpers
│   │       └── server.ts
│   └── web/                    Vite + React
│       └── src/
│           ├── components/ui/  generic building blocks (Button, Dialog…) — no business logic
│           ├── features/       one folder per domain
│           │   └── tasks/
│           │       ├── components/   TaskCard, TaskList, TaskDetail…
│           │       ├── hooks/        useTasks, useUpdateTask…
│           │       └── api.ts        calls to the API
│           ├── routes/         pages, only compose features
│           ├── lib/            api client, date helpers
│           └── styles/
└── packages/
    ├── db/                     Drizzle schema + migrations
    └── shared/                 Zod schemas + types used by api and web
```

**Rules**

- A feature imports from `components/ui`, `lib` and `shared`, never from another feature's internals.
- `components/ui` knows nothing about tasks, notes or projects.
- Validation lives once, in `packages/shared` (Zod). API and web use the same schema.
- Routes are thin. Services hold the rules. Repositories only talk to the database.

## Syntax rules

### No ternaries — use `if`/`else` and early returns

Enforced with ESLint `no-ternary`.

```ts
// ❌
const label = task.dueDate ? formatDate(task.dueDate) : "No deadline";

// ✅
function getDueLabel(task: Task) {
  if (!task.dueDate) {
    return "No deadline";
  }
  return formatDate(task.dueDate);
}
```

### In JSX: early return, or a small component

```tsx
// ❌
{
  isLoading ? <Spinner /> : <TaskList tasks={tasks} />;
}

// ✅
function TaskSection({ isLoading, tasks }: Props) {
  if (isLoading) {
    return <Spinner />;
  }
  return <TaskList tasks={tasks} />;
}
```

`{hasError && <ErrorMessage />}` is fine for showing one optional thing.

### Other rules

- **Guard clauses first**, the happy path last. Maximum two levels of nesting.
- **`async`/`await`**, no `.then()` chains.
- **No `any`.** TypeScript `strict` is on. Use `unknown` + Zod to parse outside data.
- **Named exports**, no `export default` (except where a tool demands it).
- **Full names**: `projectId`, not `pid`. Booleans start with `is`, `has` or `can`.
- **Small functions** that do one thing. Files over ~200 lines get split.
- **One component per file**, file name = component name (`TaskCard.tsx`).
- **No magic values**: statuses, limits and colours are named constants.

## Comments

Write comments the way mature open-source projects do (React, Fastify, Vite, the Linux kernel): few, short, and only where the code cannot speak for itself.

**Write a comment when**

- the _why_ is not obvious: a business rule, a trade-off, a non-obvious constraint
- there is a workaround: link the cause (`// Safari drops the drag image without this, see #87`)
- a public API (an exported function in `packages/*`, a plugin option) needs a short JSDoc

**Don't**

- restate the code: `// increment the counter`, `// return the result`
- narrate steps: `// Step 1: …`, `// Now we fetch the tasks`
- add section banners (`// ===== Helpers =====`), emojis or decorative lines
- JSDoc every function, or repeat the TypeScript types in prose
- leave commented-out code: git remembers it
- write `// TODO` without an issue: use `// TODO(#123): …`

Lowercase is fine, full sentences are not required, keep it to one or two lines.

```ts
// ❌
// This function gets the overdue tasks for the user
// It filters the tasks by checking if the due date is before now
export function getOverdueTasks(tasks: Task[]) {
  // Get the current date
  const now = new Date();
  // Filter and return
  return tasks.filter((task) => isBefore(task.dueDate, now));
}

// ✅
export function getOverdueTasks(tasks: Task[]) {
  const now = new Date();
  // completed tasks never count as overdue, even if the date has passed
  return tasks.filter((task) => !task.completedAt && isBefore(task.dueDate, now));
}
```

Commit messages and PR descriptions follow the same spirit: say what changed and why, plainly.

## Naming

| What                 | Style                | Example                   |
| -------------------- | -------------------- | ------------------------- |
| React components     | PascalCase           | `TaskCard.tsx`            |
| Hooks                | camelCase with `use` | `useTasks.ts`             |
| Other files          | dot-separated        | `tasks.service.ts`        |
| Functions, variables | camelCase            | `getDueLabel`             |
| Constants            | UPPER_SNAKE          | `MAX_TITLE_LENGTH`        |
| Types                | PascalCase           | `Task`, `CreateTaskInput` |
| Database tables      | snake_case plural    | `task_labels`             |

## Tests

- **Vitest** for unit and API tests; API tests run against a real Postgres in CI.
- Test behaviour, not implementation details.
- Every bug fix gets a test that would have caught it.
