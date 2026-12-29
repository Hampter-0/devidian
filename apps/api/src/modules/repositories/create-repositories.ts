import type { Database } from "@devidian/db";
import type { Env } from "../../config/env.js";
import type { Logger } from "../../config/logger.js";
import { createSecretBox } from "../../config/secret-box.js";
import type { LiveHub } from "../live/live-hub.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { StoriesRepository } from "../tasks/stories.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TasksService } from "../tasks/tasks.service.js";
import { createCodeAccountsRepository } from "./code-accounts.repository.js";
import { createCodeAccountsService } from "./code-accounts.service.js";
import { createGithubAppRepository } from "./github-app.repository.js";
import { createGithubAppService } from "./github-app.service.js";
import type { AskHost } from "./gitlab-host.js";
import { createPullsService } from "./pulls.service.js";
import { isReachable } from "./reachable.js";
import { createRepoHosts } from "./repo-hosts.js";
import { createRepoSync } from "./repo-sync.js";
import { createRepositoriesRepository } from "./repositories.repository.js";
import { createRepositoriesService } from "./repositories.service.js";
import { createTaskMoves } from "./task-moves.js";

interface CreateRepositoriesParts {
  env: Env;
  logger: Logger;
  ask: AskHost;
  projects: ProjectsRepository;
  sections: SectionsRepository;
  access: TaskAccessRepository;
  tasks: TasksService;
  stories: StoriesRepository;
  hub: LiveHub;
}

function hookBaseOf(appUrl: string) {
  if (!isReachable(appUrl)) {
    return undefined;
  }
  return appUrl;
}

export function createRepositories(db: Database, parts: CreateRepositoriesParts) {
  const { env, logger, ask, projects, sections, access, tasks, stories, hub } = parts;
  const box = createSecretBox(env.AUTH_SECRET);
  const apps = createGithubAppRepository(db);
  const repositories = createRepositoriesRepository(db);
  const hosts = createRepoHosts({ apps, box, ask });
  const githubApp = createGithubAppService({ apps, hosts, box, appUrl: env.APP_URL });
  const repoSync = createRepoSync({
    repositories,
    apps,
    hosts,
    moves: createTaskMoves({ repositories, tasks, stories }),
    hub,
    onError: (error) => {
      logger.error(error, "could not read a repository");
    },
  });
  const service = createRepositoriesService({
    repositories,
    projects,
    sections,
    access,
    github: githubApp,
    hosts,
    sync: repoSync,
    box,
    hookBase: hookBaseOf(env.APP_URL),
  });
  const codeAccounts = createCodeAccountsService({
    accounts: createCodeAccountsRepository(db),
    apps,
    ask,
    box,
    appUrl: env.APP_URL,
  });
  return {
    githubApp,
    repoSync,
    codeAccounts,
    repositoriesStore: repositories,
    repositories: service,
    pulls: createPullsService({
      repositories,
      open: service.open,
      accounts: codeAccounts,
      sync: repoSync,
      ask,
    }),
  };
}

export type RepositoryServices = ReturnType<typeof createRepositories>;
