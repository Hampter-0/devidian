import { randomBytes, timingSafeEqual } from "node:crypto";
import type {
  ConnectRepositoryInput,
  ProjectCode,
  RepoCommit,
  Repository,
  SessionUser,
  UpdateRepositoryInput,
} from "@devidian/shared";
import type { SecretBox } from "../../config/secret-box.js";
import { PrivateAddressError } from "../../network/public-address.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { GithubAppService } from "./github-app.service.js";
import { RepoHostError } from "./repo-host.js";
import type { RepoHosts } from "./repo-hosts.js";
import type { RepoSync } from "./repo-sync.js";
import type {
  BranchRow,
  PullRow,
  RepositoriesRepository,
  RepositoryRow,
} from "./repositories.repository.js";

// Something else than not finding it, said in a way the person can do something with.
export class RepositoryProblem extends Error {
  constructor(
    message: string,
    readonly code = 409,
  ) {
    super(message);
  }
}

// Undefined means not found.
export interface RepositoriesService {
  code: (actor: SessionUser, key: string) => Promise<ProjectCode | undefined>;
  ofTask: (actor: SessionUser, taskId: string) => Promise<ProjectCode | undefined>;
  connect: (
    actor: SessionUser,
    key: string,
    input: ConnectRepositoryInput,
  ) => Promise<Repository | undefined>;
  update: (
    actor: SessionUser,
    id: string,
    input: UpdateRepositoryInput,
  ) => Promise<Repository | undefined>;
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  refresh: (actor: SessionUser, id: string) => Promise<Repository | undefined>;
  commits: (actor: SessionUser, id: string, branch: string) => Promise<RepoCommit[] | undefined>;
  // Whether this is really GitLab telling about this repository.
  isFromGitlab: (id: string, secret: string) => Promise<boolean>;
}

interface RepositoriesParts {
  repositories: RepositoriesRepository;
  projects: Pick<ProjectsRepository, "findVisible">;
  sections: Pick<SectionsRepository, "belongsTo">;
  access: Pick<TaskAccessRepository, "ownerOf" | "visible">;
  github: Pick<GithubAppService, "repositories">;
  hosts: RepoHosts;
  sync: Pick<RepoSync, "sync">;
  box: SecretBox;
  // Where GitLab can tell about changes; undefined when it can't reach this server.
  hookBase: string | undefined;
}

const isAdmin = ({ role }: SessionUser) => role === "owner" || role === "admin";

function toRepository(row: RepositoryRow): Repository {
  const { id, provider, path, url, defaultBranch, completesTasks, problem } = row;
  const { startedSectionId, openedSectionId, mergedSectionId } = row;
  return {
    id,
    provider,
    path,
    url,
    defaultBranch,
    startedSectionId,
    openedSectionId,
    mergedSectionId,
    completesTasks,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    problem,
  };
}

const toBranch = (row: BranchRow) => ({ ...row, committedAt: row.committedAt.toISOString() });

function toPull(row: PullRow): ProjectCode["pulls"][number] {
  return {
    ...row,
    author: row.author as { name: string; image: string | null } | null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// The address of the project as someone copies it, also from a page inside it.
function gitlabPlace(address: string) {
  const { origin, pathname } = new URL(address);
  const [path = ""] = pathname.split("/-/");
  const project = decodeURIComponent(path)
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.git$/, "");
  if (!project.includes("/")) {
    throw new RepositoryProblem("Use the address of a project, with its group in it", 400);
  }
  return { host: origin, project };
}

// What talks to the host can fail for reasons the person can do something about.
async function explained<T>(work: () => Promise<T>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RepoHostError || error instanceof PrivateAddressError) {
      throw new RepositoryProblem(error.message);
    }
    throw error;
  }
}

// A repository on GitHub shows what the app of the workspace can see, so only admins choose which
// project gets it. For GitLab someone needs a token of their own.
export function createRepositoriesService(parts: RepositoriesParts): RepositoriesService {
  const { repositories, projects, sections, access, github, hosts, sync, box, hookBase } = parts;

  async function projectOf(actor: SessionUser, key: string) {
    const project = await projects.findVisible(actor.id, key.toUpperCase());
    if (!project || (await access.ownerOf(project.id))) {
      return undefined;
    }
    return project;
  }

  async function open(actor: SessionUser, id: string) {
    const row = await repositories.find(id);
    if (!row || !(await projectOf(actor, row.projectKey))) {
      return undefined;
    }
    return row;
  }

  async function codeOf(rows: RepositoryRow[]): Promise<ProjectCode> {
    const ids = rows.map(({ id }) => id);
    if (ids.length === 0) {
      return { repositories: [], branches: [], pulls: [] };
    }
    const [branches, pulls] = await Promise.all([
      repositories.branches(ids),
      repositories.pulls(ids),
    ]);
    return {
      repositories: rows.map(toRepository),
      branches: branches.map(toBranch),
      pulls: pulls.map(toPull),
    };
  }

  async function shown(id: string) {
    const row = await repositories.find(id);
    return row && toRepository(row);
  }

  async function onGithub(actor: SessionUser, externalId: string) {
    if (!isAdmin(actor)) {
      throw new RepositoryProblem("Ask an admin to connect a repository on GitHub", 403);
    }
    const found = (await github.repositories()).find((one) => one.externalId === externalId);
    if (!found) {
      throw new RepositoryProblem("The app on GitHub can't see this repository");
    }
    const { path, url, defaultBranch, installationId } = found;
    const host = "https://github.com";
    return { host, externalId, path, url, defaultBranch, installationId };
  }

  async function onGitlab(address: string, plainToken: string) {
    const { host, project } = gitlabPlace(address);
    const token = box.lock(plainToken);
    const about = await hosts.gitlab({ host, externalId: project, token }).repository();
    return { host, token, ...about };
  }

  async function detailsFor(actor: SessionUser, input: ConnectRepositoryInput) {
    if (input.provider === "github") {
      return onGithub(actor, input.externalId);
    }
    return onGitlab(input.url, input.token);
  }

  // Without it the repository is read every few minutes.
  async function askToTell(row: RepositoryRow) {
    if (row.provider !== "gitlab" || !hookBase) {
      return;
    }
    const secret = randomBytes(24).toString("base64url");
    const url = `${hookBase}/api/repo-events/gitlab/${row.id}`;
    const hookId = await hosts.gitlab(row).addHook(url, secret);
    if (hookId !== undefined) {
      await repositories.update(row.id, { hookId, hookSecret: box.lock(secret) });
    }
  }

  // It may be gone already, or the token may have run out.
  async function stopTelling(row: RepositoryRow) {
    try {
      if (row.hookId !== null) {
        await hosts.gitlab(row).removeHook(row.hookId);
      }
    } catch {
      return;
    }
  }

  return {
    code: async (actor, key) => {
      const project = await projectOf(actor, key);
      return project && codeOf(await repositories.list(project.id));
    },
    ofTask: async (actor, taskId) => {
      if (!(await access.visible(actor.id, [taskId])).has(taskId)) {
        return undefined;
      }
      const all: ProjectCode = { repositories: [], branches: [], pulls: [] };
      for (const { projectId, key, number } of await repositories.refsOf(taskId)) {
        // A task can be open to people who don't see the project.
        if (!(await projectOf(actor, key))) {
          continue;
        }
        const code = await codeOf(await repositories.list(projectId));
        const isAbout = ({ tasks }: { tasks: string[] }) =>
          tasks.includes(`${key}-${number.toString()}`);
        all.repositories.push(...code.repositories);
        all.branches.push(...code.branches.filter(isAbout));
        all.pulls.push(...code.pulls.filter(isAbout));
      }
      return all;
    },
    connect: async (actor, key, input) => {
      const project = await projectOf(actor, key);
      if (!project) {
        return undefined;
      }
      const details = await explained(() => detailsFor(actor, input));
      const id = await repositories.create({
        ...details,
        provider: input.provider,
        projectId: project.id,
        createdById: actor.id,
      });
      const row = id && (await repositories.find(id));
      if (!row) {
        throw new RepositoryProblem("This project has that repository already");
      }
      await explained(() => askToTell(row));
      await sync.sync(row);
      return shown(row.id);
    },
    update: async (actor, id, { token, ...changes }) => {
      const row = await open(actor, id);
      if (!row) {
        return undefined;
      }
      const chosen = [changes.startedSectionId, changes.openedSectionId, changes.mergedSectionId];
      for (const sectionId of chosen) {
        if (sectionId && !(await sections.belongsTo(row.projectId, sectionId))) {
          throw new RepositoryProblem("This section isn't in the project", 400);
        }
      }
      if (token && row.provider === "gitlab") {
        const locked = box.lock(token);
        await explained(() => hosts.gitlab({ ...row, token: locked }).repository());
        await repositories.update(id, { token: locked, problem: null });
        await sync.sync(row);
      }
      if (Object.keys(changes).length > 0) {
        await repositories.update(id, changes);
      }
      return shown(id);
    },
    remove: async (actor, id) => {
      const row = await open(actor, id);
      if (!row) {
        return false;
      }
      await stopTelling(row);
      await repositories.remove(id);
      return true;
    },
    refresh: async (actor, id) => {
      const row = await open(actor, id);
      if (!row) {
        return undefined;
      }
      await sync.sync(row);
      return shown(id);
    },
    commits: async (actor, id, branch) => {
      const row = await open(actor, id);
      if (!row) {
        return undefined;
      }
      return explained(async () => (await hosts.of(row)).commits(branch));
    },
    isFromGitlab: async (id, secret) => {
      const row = await repositories.find(id);
      if (!row?.hookSecret) {
        return false;
      }
      const expected = Buffer.from(box.open(row.hookSecret));
      const given = Buffer.from(secret);
      return expected.length === given.length && timingSafeEqual(expected, given);
    },
  };
}
