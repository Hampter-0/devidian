import { APP_NAME, type Workspace } from "@devidian/shared";
import { detectImageType } from "../../uploads/image-type.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import type { WorkspaceRepository, WorkspaceRow } from "./workspace.repository.js";

export const LOGO_ROUTE = "/api/workspace/logo";

export type LogoResult = "ok" | "unsupported-type" | "no-workspace";

export interface WorkspaceService {
  get: () => Promise<Workspace>;
  rename: (name: string) => Promise<Workspace | undefined>;
  setLogo: (file: Buffer) => Promise<LogoResult>;
  removeLogo: () => Promise<void>;
}

function toWorkspace(row: WorkspaceRow): Workspace {
  let logoUrl: string | null = null;
  if (row.logo) {
    logoUrl = `${LOGO_ROUTE}/${row.logo}`;
  }
  return { name: row.name, logoUrl };
}

export function createWorkspaceService(
  repository: WorkspaceRepository,
  storage: ImageStorage,
): WorkspaceService {
  async function replaceLogo(row: WorkspaceRow, logo: string | null) {
    await repository.update(row.id, { logo });
    if (row.logo) {
      await storage.remove(row.logo);
    }
  }

  return {
    // Before setup there is no workspace yet; the login and setup pages still need a name.
    get: async () => {
      const row = await repository.find();
      if (!row) {
        return { name: APP_NAME, logoUrl: null };
      }
      return toWorkspace(row);
    },
    rename: async (name) => {
      const row = await repository.find();
      if (!row) {
        return undefined;
      }
      await repository.update(row.id, { name });
      return toWorkspace({ ...row, name });
    },
    setLogo: async (file) => {
      const type = detectImageType(file);
      if (!type) {
        return "unsupported-type";
      }
      const row = await repository.find();
      if (!row) {
        return "no-workspace";
      }
      await replaceLogo(row, await storage.save(file, type.extension));
      return "ok";
    },
    removeLogo: async () => {
      const row = await repository.find();
      if (row) {
        await replaceLogo(row, null);
      }
    },
  };
}
