import type { ApiToken, CreateApiTokenInput } from "@devidian/shared";

export interface FakeApiTokensState {
  apiTokens: ApiToken[];
}

export const FAKE_TOKEN_SECRET = "dvd_hampter1234";

export function fakeApiToken(name: string, changes: Partial<ApiToken> = {}): ApiToken {
  return {
    id: crypto.randomUUID(),
    name,
    access: "write",
    ending: "1234",
    createdAt: new Date().toISOString(),
    expiresAt: null,
    lastUsedAt: null,
    ...changes,
  };
}

export function apiTokensResponse(
  state: FakeApiTokensState,
  url: string,
  method: string,
  body: unknown,
) {
  if (url === "/api/api-tokens" && method === "GET") {
    return Response.json(state.apiTokens);
  }
  if (url === "/api/api-tokens") {
    const { name, access } = body as CreateApiTokenInput;
    const token = fakeApiToken(name, { access });
    state.apiTokens.push(token);
    return Response.json({ token, secret: FAKE_TOKEN_SECRET }, { status: 201 });
  }
  const id = /^\/api\/api-tokens\/(.+)$/.exec(url)?.[1];
  if (!id) {
    return undefined;
  }
  state.apiTokens = state.apiTokens.filter((token) => token.id !== id);
  return new Response(null, { status: 204 });
}
