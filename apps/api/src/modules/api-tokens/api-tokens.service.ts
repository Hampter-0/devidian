import { createHash, randomBytes } from "node:crypto";
import {
  API_TOKEN_PREFIX,
  type ApiToken,
  type CreateApiTokenInput,
  type CreatedApiToken,
  type SessionUser,
} from "@devidian/shared";
import type { ApiTokensRepository, TokenOwner } from "./api-tokens.repository.js";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const ENDING = 4;

export interface ApiTokensService {
  list: (actor: SessionUser) => Promise<ApiToken[]>;
  create: (actor: SessionUser, input: CreateApiTokenInput) => Promise<CreatedApiToken>;
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  // Whose token it is; undefined when it doesn't work, or not anymore.
  ownerOf: (secret: string, now?: Date) => Promise<TokenOwner | undefined>;
}

interface ApiTokensParts {
  tokens: ApiTokensRepository;
  // Tells the person by email, in case it wasn't them.
  sendCreated: (user: SessionUser, tokenName: string) => Promise<void>;
  onError: (error: unknown) => void;
}

// A token is random enough that a plain hash can't be guessed back.
const hashOf = (secret: string) => createHash("sha256").update(secret).digest("hex");

function endOf(days: number | null) {
  if (days === null) {
    return null;
  }
  return new Date(Date.now() + days * DAY);
}

export function createApiTokensService(parts: ApiTokensParts): ApiTokensService {
  const { tokens, sendCreated, onError } = parts;

  return {
    list: (actor) => tokens.list(actor.id),
    create: async (actor, { name, access, days }) => {
      const secret = `${API_TOKEN_PREFIX}${randomBytes(32).toString("hex")}`;
      const token = await tokens.create(actor.id, {
        name,
        access,
        hash: hashOf(secret),
        ending: secret.slice(-ENDING),
        expiresAt: endOf(days),
      });
      await sendCreated(actor, name).catch(onError);
      return { token, secret };
    },
    remove: (actor, id) => tokens.remove(actor.id, id),
    ownerOf: async (secret, now = new Date()) => {
      const owner = await tokens.findOwner(hashOf(secret));
      if (!owner || (owner.expiresAt && owner.expiresAt <= now)) {
        return undefined;
      }
      await tokens.used(owner.tokenId, now, new Date(now.getTime() - MINUTE));
      return owner;
    },
  };
}
