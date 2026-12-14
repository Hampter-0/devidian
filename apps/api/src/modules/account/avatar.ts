import { AVATAR_TYPES } from "@devidian/shared";
import { detectImageType } from "../../uploads/image-type.js";
import type { ImageStorage } from "../../uploads/image-storage.js";
import type { AccountRepository } from "./account.repository.js";

export const AVATAR_ROUTE = "/api/avatars";

export type AvatarResult = "ok" | "unsupported-type";

export interface Avatars {
  set: (userId: string, file: Buffer) => Promise<AvatarResult>;
  remove: (userId: string) => Promise<void>;
}

// GitHub avatars are external URLs; only files we stored ourselves get deleted.
function storedFileName(image: string | null) {
  const prefix = `${AVATAR_ROUTE}/`;
  if (!image?.startsWith(prefix)) {
    return undefined;
  }
  return image.slice(prefix.length);
}

export function createAvatars(repository: AccountRepository, storage: ImageStorage): Avatars {
  async function replace(userId: string, image: string | null) {
    const previous = storedFileName(await repository.image(userId));
    await repository.setImage(userId, image);
    if (previous) {
      await storage.remove(previous);
    }
  }

  return {
    set: async (userId, file) => {
      const type = detectImageType(file);
      if (!type || !(AVATAR_TYPES as readonly string[]).includes(type.mimeType)) {
        return "unsupported-type";
      }
      const name = await storage.save(file, type.extension);
      await replace(userId, `${AVATAR_ROUTE}/${name}`);
      return "ok";
    },
    remove: (userId) => replace(userId, null),
  };
}
