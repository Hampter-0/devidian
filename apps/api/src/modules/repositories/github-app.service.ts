import type {
  GithubApp,
  GithubManifest,
  GithubRepository,
  MakeGithubAppInput,
  SessionUser,
} from "@devidian/shared";
import { z } from "zod";
import type { SecretBox } from "../../config/secret-box.js";
import type { GithubAppRepository, GithubAppRow } from "./github-app.repository.js";
import { askGithub } from "./github-client.js";
import { isReachable } from "./reachable.js";
import type { RepoHosts } from "./repo-hosts.js";

export interface FoundOnGithub extends GithubRepository {
  installationId: number;
  url: string;
  defaultBranch: string | null;
}

export interface GithubAppService {
  get: () => Promise<GithubApp | null>;
  // What GitHub needs to know to make an app for this workspace.
  manifest: (actor: SessionUser, input: MakeGithubAppInput) => GithubManifest;
  // Where to go on: choosing the repositories. Undefined when it wasn't asked for here.
  finish: (actor: SessionUser, code: string, state: string) => Promise<string | undefined>;
  remove: () => Promise<void>;
  repositories: () => Promise<FoundOnGithub[]>;
  // Whether a message comes from GitHub, to be checked with this key.
  hookSecret: () => Promise<string | undefined>;
}

interface AppParts {
  apps: GithubAppRepository;
  hosts: Pick<RepoHosts, "github">;
  box: SecretBox;
  appUrl: string;
}

// GitHub lets the app be made within an hour.
const STATE_LASTS = 60 * 60 * 1000;
const PAGE = 100;
const MOST_PAGES = 20;
const NAME_MAX = 34;

const stateSchema = z.object({ userId: z.string(), until: z.number() });

const madeSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  html_url: z.string(),
  client_id: z.string(),
  client_secret: z.string(),
  pem: z.string(),
  webhook_secret: z.string().nullish(),
});

const installationsSchema = z.array(
  z.object({ id: z.number(), suspended_at: z.string().nullish() }),
);

const repositoriesSchema = z.object({
  repositories: z.array(
    z.object({
      node_id: z.string(),
      full_name: z.string(),
      private: z.boolean(),
      html_url: z.string(),
      default_branch: z.string().nullish(),
    }),
  ),
});

const installUrlOf = (slug: string) => `https://github.com/apps/${slug}/installations/new`;

export function createGithubAppService(parts: AppParts): GithubAppService {
  const { apps, hosts, box, appUrl } = parts;
  const tells = isReachable(appUrl);

  function toApp({ name, url, slug, webhookSecret }: GithubAppRow): GithubApp {
    return { name, url, installUrl: installUrlOf(slug), hearsChanges: webhookSecret !== null };
  }

  function hookPart() {
    // GitHub doesn't take an address it can't reach.
    if (!tells) {
      return {};
    }
    return {
      hook_attributes: { url: `${appUrl}/api/repo-events/github`, active: true },
      default_events: ["push", "create", "delete", "pull_request", "pull_request_review"].concat([
        "check_suite",
        "status",
        "repository",
      ]),
    };
  }

  function isAskedBy(actor: SessionUser, state: string) {
    try {
      const { userId, until } = stateSchema.parse(JSON.parse(box.open(state)));
      return userId === actor.id && until > Date.now();
    } catch {
      return false;
    }
  }

  async function repositoriesOf(installationId: number) {
    const client = await hosts.github();
    const found: FoundOnGithub[] = [];
    for (let page = 1; page <= MOST_PAGES; page += 1) {
      const path = `/installation/repositories?per_page=${PAGE.toString()}&page=${page.toString()}`;
      const answer = await client.asInstallation(installationId, path);
      const { repositories } = repositoriesSchema.parse(answer);
      for (const one of repositories) {
        found.push({
          externalId: one.node_id,
          path: one.full_name,
          private: one.private,
          url: one.html_url,
          defaultBranch: one.default_branch ?? null,
          installationId,
        });
      }
      if (repositories.length < PAGE) {
        break;
      }
    }
    return found;
  }

  return {
    get: async () => {
      const app = await apps.find();
      if (!app) {
        return null;
      }
      return toApp(app);
    },
    manifest: ({ id }, { organization }) => {
      const state = box.lock(JSON.stringify({ userId: id, until: Date.now() + STATE_LASTS }));
      let page = "https://github.com/settings/apps/new";
      if (organization) {
        page = `https://github.com/organizations/${organization}/settings/apps/new`;
      }
      const manifest = {
        // Names of apps are taken by the whole of GitHub, so this one says where it is for.
        name: `Devidian ${new URL(appUrl).hostname}`.slice(0, NAME_MAX),
        url: appUrl,
        redirect_url: `${appUrl}/api/github-app/made`,
        setup_url: `${appUrl}/settings/integrations`,
        callback_urls: [`${appUrl}/api/github-account/callback`],
        public: false,
        default_permissions: {
          metadata: "read",
          contents: "write",
          pull_requests: "write",
          checks: "read",
          statuses: "read",
        },
        ...hookPart(),
      };
      return {
        action: `${page}?state=${encodeURIComponent(state)}`,
        manifest: JSON.stringify(manifest),
      };
    },
    finish: async (actor, code, state) => {
      if (!isAskedBy(actor, state)) {
        return undefined;
      }
      const path = `/app-manifests/${encodeURIComponent(code)}/conversions`;
      const made = madeSchema.parse(await askGithub(path, null, {}));
      let webhookSecret: string | null = null;
      if (tells && made.webhook_secret) {
        webhookSecret = box.lock(made.webhook_secret);
      }
      const app = {
        id: made.id,
        slug: made.slug,
        name: made.name,
        url: made.html_url,
        clientId: made.client_id,
        clientSecret: box.lock(made.client_secret),
        privateKey: box.lock(made.pem),
        webhookSecret,
      };
      await apps.save(app, actor.id);
      return installUrlOf(app.slug);
    },
    remove: () => apps.remove(),
    repositories: async () => {
      const client = await hosts.github();
      const answer = await client.asApp("/app/installations?per_page=100");
      const active = installationsSchema.parse(answer).filter((one) => !one.suspended_at);
      const found = await Promise.all(active.map(({ id }) => repositoriesOf(id)));
      return found.flat().sort((a, b) => a.path.localeCompare(b.path));
    },
    hookSecret: async () => {
      const app = await apps.find();
      if (!app?.webhookSecret) {
        return undefined;
      }
      return box.open(app.webhookSecret);
    },
  };
}
