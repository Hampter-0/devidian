import { APP_NAME, ICON_SIZE, type UpdateWorkspaceInput, type Workspace } from "@devidian/shared";
import { detectImageType, pngSize } from "../../uploads/image-type.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import type { WorkspaceRepository, WorkspaceRow } from "./workspace.repository.js";

export type BrandImage = "logo" | "icon";

export const imageRoute = (kind: BrandImage) => `/api/workspace/${kind}`;

export type ImageResult = "ok" | "unsupported-type" | "no-workspace";

export interface WorkspaceService {
  get: () => Promise<Workspace>;
  update: (changes: UpdateWorkspaceInput) => Promise<Workspace | undefined>;
  setImage: (kind: BrandImage, file: Buffer) => Promise<ImageResult>;
  removeImage: (kind: BrandImage) => Promise<void>;
  // As it was uploaded, when there is one.
  readImage: (kind: BrandImage) => Promise<Buffer | undefined>;
}

function urlOf(kind: BrandImage, row: WorkspaceRow) {
  const file = row[kind];
  if (!file) {
    return null;
  }
  return `${imageRoute(kind)}/${file}`;
}

function toWorkspace(row: WorkspaceRow): Workspace {
  const { name, accent } = row;
  return { name, accent, logoUrl: urlOf("logo", row), iconUrl: urlOf("icon", row) };
}

function extensionFor(kind: BrandImage, file: Buffer) {
  const extension = detectImageType(file)?.extension;
  if (kind === "logo") {
    return extension;
  }
  const { width, height } = pngSize(file) ?? {};
  if (width === ICON_SIZE && height === ICON_SIZE) {
    return extension;
  }
  return undefined;
}

export function createWorkspaceService(
  repository: WorkspaceRepository,
  storage: ImageStorage,
): WorkspaceService {
  async function replace(kind: BrandImage, row: WorkspaceRow, file: string | null) {
    await repository.update(row.id, { [kind]: file });
    const old = row[kind];
    if (old) {
      await storage.remove(old);
    }
  }

  return {
    // Before setup there is no workspace yet; the login and setup pages still need a name.
    get: async () => {
      const row = await repository.find();
      if (!row) {
        return { name: APP_NAME, logoUrl: null, iconUrl: null, accent: null };
      }
      return toWorkspace(row);
    },
    update: async ({ name, accent }) => {
      const row = await repository.find();
      if (!row) {
        return undefined;
      }
      const changed = { ...row, name: name ?? row.name };
      if (accent !== undefined) {
        changed.accent = accent;
      }
      await repository.update(row.id, { name: changed.name, accent: changed.accent });
      return toWorkspace(changed);
    },
    setImage: async (kind, file) => {
      const extension = extensionFor(kind, file);
      if (!extension) {
        return "unsupported-type";
      }
      const row = await repository.find();
      if (!row) {
        return "no-workspace";
      }
      await replace(kind, row, await storage.save(file, extension));
      return "ok";
    },
    removeImage: async (kind) => {
      const row = await repository.find();
      if (row) {
        await replace(kind, row, null);
      }
    },
    readImage: async (kind) => {
      const file = (await repository.find())?.[kind];
      if (!file) {
        return undefined;
      }
      return storage.read(file);
    },
  };
}
